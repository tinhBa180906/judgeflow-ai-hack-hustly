import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Quote,
  Save,
  Scale,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  buildDefaultScoresForRubric,
  computeWeightedScore100,
  useJudgeFlow,
} from '../context/JudgeFlowContext.tsx';
import {
  evaluateSubmission,
  FrontendApiError,
  generateFeedback,
} from '../services/api.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { ErrorBanner, type UiErrorState } from '../components/ErrorBanner.tsx';
import { TelemetryBadge } from '../components/TelemetryBadge.tsx';
import type { AiTelemetryMeta, SubmissionEvaluation } from '../types/judgeflow.ts';

function renderHighlightedText(
  fullText: string,
  activeQuote: string | null,
  highlightRef: React.RefObject<HTMLElement | null>
) {
  if (!activeQuote || activeQuote.trim().length < 4) {
    return fullText;
  }

  const lowerFull = fullText.toLowerCase();
  const trimmedQuote = activeQuote.trim();
  let matchIndex = lowerFull.indexOf(trimmedQuote.toLowerCase());
  let matchLength = trimmedQuote.length;

  // Fallback: try matching first 40 chars if quote was slightly truncated
  if (matchIndex === -1 && trimmedQuote.length > 40) {
    const prefix = trimmedQuote.slice(0, 40).toLowerCase();
    matchIndex = lowerFull.indexOf(prefix);
    matchLength = Math.min(trimmedQuote.length, fullText.length - matchIndex);
  }

  if (matchIndex === -1) {
    return fullText;
  }

  const before = fullText.slice(0, matchIndex);
  const matched = fullText.slice(matchIndex, matchIndex + matchLength);
  const after = fullText.slice(matchIndex + matchLength);

  return (
    <>
      {before}
      <mark ref={highlightRef} className="jf-quote-highlight font-medium">
        {matched}
      </mark>
      {after}
    </>
  );
}

export function JudgingCopilotPage() {
  const {
    rubric,
    submissions,
    selectedSubmissionId,
    setSelectedSubmissionId,
    evaluationsBySubmissionId,
    setEvaluationForSubmission,
    judgeScoresBySubmissionId,
    setJudgeScore,
    judgeNotesBySubmissionId,
    setJudgeNotes,
    savedDecisionsAt,
    saveJudgeDecision,
    setFeedbackCardForSubmission,
    setActiveTab,
    setLatestTelemetry,
  } = useJudgeFlow();

  const submission =
    submissions.find((s) => s.id === selectedSubmissionId) ?? submissions[0];
  const evaluation = submission ? evaluationsBySubmissionId[submission.id] : undefined;

  const currentScores =
    (submission && judgeScoresBySubmissionId[submission.id]) ||
    buildDefaultScoresForRubric(rubric, evaluation);
  const currentNotes = (submission && judgeNotesBySubmissionId[submission.id]) ?? '';
  const savedAt = submission ? savedDecisionsAt[submission.id] : undefined;

  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [isGeneratingCard, setIsGeneratingCard] = useState<boolean>(false);
  const [error, setError] = useState<UiErrorState | null>(null);
  const [lastAction, setLastAction] = useState<'evaluate' | 'feedback' | null>(null);
  const [localMeta, setLocalMeta] = useState<AiTelemetryMeta | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  const highlightRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (activeQuote && highlightRef.current) {
      highlightRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeQuote]);

  if (!submission) {
    return (
      <div className="jf-card rounded-2xl p-8 text-center text-sm text-zinc-400">
        Chưa có bài nộp nào. Vui lòng quay lại Compliance Gate để thêm bài nộp.
      </div>
    );
  }

  const weightedTotal100 = computeWeightedScore100(rubric, currentScores);

  function toggleCriterion(id: string) {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: prev[id] === false ? true : false,
    }));
  }

  async function handleRunAiEvaluation() {
    setError(null);
    setLastAction('evaluate');
    setIsEvaluating(true);
    try {
      const res = await evaluateSubmission({
        rubric,
        submission,
      });
      setEvaluationForSubmission(submission.id, res.evaluation);
      setLocalMeta(res.meta);
      setLatestTelemetry(res.meta);
    } catch (err) {
      if (err instanceof FrontendApiError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({
          code: 'NETWORK_ERROR',
          message: err instanceof Error ? err.message : 'Không thể kết nối /api/evaluate-submission.',
        });
      }
    } finally {
      setIsEvaluating(false);
    }
  }

  function handleSaveDecision() {
    saveJudgeDecision(submission.id);
    setSaveToast('Đã lưu quyết định chấm điểm của giám khảo vào trình duyệt (localStorage).');
    window.setTimeout(() => setSaveToast(null), 3500);
  }

  async function handleGenerateFeedbackCard() {
    setError(null);
    setLastAction('feedback');
    setIsGeneratingCard(true);

    const evalPayload: SubmissionEvaluation = evaluation ?? {
      overallStatus: 'PASS',
      issues: [],
      criteriaEvaluations: rubric.criteria.map((c) => ({
        criterionId: c.id,
        criterionName: c.name,
        weight: c.weight,
        evidenceQuotes: [],
        strengths: ['Giám khảo đã rà soát trực tiếp bài nộp.'],
        gaps: ['Xem nhận xét trực tiếp từ giám khảo.'],
        suggestedRange: {
          min: currentScores[c.id] ?? 3,
          max: currentScores[c.id] ?? 3,
        },
        judgeGuidance: 'Đánh giá trực tiếp bởi giám khảo.',
      })),
    };

    try {
      saveJudgeDecision(submission.id);
      const res = await generateFeedback({
        rubric,
        submission,
        evaluation: evalPayload,
        judgeScores: currentScores,
        judgeNotes: currentNotes,
      });
      setFeedbackCardForSubmission(submission.id, res.feedbackCard);
      setLocalMeta(res.meta);
      setLatestTelemetry(res.meta);
      setActiveTab('feedback-card');
    } catch (err) {
      if (err instanceof FrontendApiError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({
          code: 'NETWORK_ERROR',
          message: err instanceof Error ? err.message : 'Không thể kết nối /api/generate-feedback.',
        });
      }
    } finally {
      setIsGeneratingCard(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Bar: Team Switcher + Refined Human-in-the-Loop Strip */}
      <div className="jf-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/[0.10] px-3 py-1 text-[11px] font-medium tracking-wide text-violet-300">
              <Scale className="h-3.5 w-3.5" />
              Bước 3 • Evidence-Anchored Judging Copilot (Màn hình trọng tâm)
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-zinc-50">
              Chấm điểm neo bằng chứng nguyên văn — {submission.teamName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {submissions.map((item) => {
              const isSelected = item.id === submission.id;
              const itemEval = evaluationsBySubmissionId[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedSubmissionId(item.id);
                    setActiveQuote(null);
                    setError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? 'bg-white font-semibold text-zinc-950'
                      : 'border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-white/[0.16] hover:bg-white/[0.06]'
                  }`}
                >
                  <span>{item.teamName}</span>
                  {itemEval ? (
                    <span
                      className={`h-2 w-2 rounded-full ${
                        itemEval.overallStatus === 'PASS'
                          ? 'bg-emerald-400'
                          : itemEval.overallStatus === 'WARNING'
                            ? 'bg-amber-400'
                            : 'bg-rose-400'
                      }`}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Subtle Human-in-the-Loop Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-gradient-to-r from-violet-500/[0.07] via-[#151721] to-emerald-500/[0.06] px-4 py-3 text-xs">
          <div className="flex items-center gap-2.5 text-zinc-200">
            <UserCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong className="text-zinc-50">Human-in-the-Loop:</strong> AI trích dẫn bằng chứng nguyên văn &amp; gợi ý khoảng tham khảo —{' '}
              <strong className="text-emerald-300">Giám khảo quyết định 100% điểm cuối (1–5)</strong> và tổng điểm được tính xác định bằng công thức toán học.
            </span>
          </div>

          <button
            type="button"
            disabled={isEvaluating}
            onClick={() => void handleRunAiEvaluation()}
            className="jf-btn-ai inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs disabled:opacity-60"
          >
            {isEvaluating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Đang trích dẫn bằng chứng...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-violet-300" />
                <span>{evaluation ? 'Chạy lại AI Trích dẫn' : 'Chạy AI Kiểm tra & Trích dẫn Bằng chứng'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {localMeta ? <TelemetryBadge meta={localMeta} label="Judging Copilot AI" /> : null}

      {error ? (
        <ErrorBanner
          error={error}
          onRetry={
            lastAction === 'evaluate'
              ? () => void handleRunAiEvaluation()
              : lastAction === 'feedback'
                ? () => void handleGenerateFeedbackCard()
                : undefined
          }
          onDismiss={() => setError(null)}
        />
      ) : null}

      {/* Main Split 2-Column Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Dark Editorial Document Reader */}
        <section className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#0D0F14] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] lg:col-span-5 lg:max-h-[840px]">
          <div className="border-b border-white/[0.07] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold tracking-tight text-zinc-50">
                  {submission.projectName}
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Đội thi: <strong className="text-zinc-200">{submission.teamName}</strong> • Hướng:{' '}
                  <strong className="text-zinc-200">{submission.direction}</strong>
                </p>
              </div>
              <StatusBadge status={evaluation ? evaluation.overallStatus : 'PENDING'} />
            </div>

            <div className="mt-3 flex flex-wrap gap-2 font-mono text-[11px] tabular-nums">
              <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-1 text-zinc-300">
                {submission.memberCount} thành viên
              </span>
              <span
                className={`rounded-md border px-2 py-1 ${
                  submission.pageCount > 1
                    ? 'border-rose-500/25 bg-rose-500/10 text-rose-300'
                    : 'border-white/[0.08] bg-white/[0.04] text-zinc-300'
                }`}
              >
                {submission.pageCount} trang A4
              </span>
              <span
                className={`rounded-md border px-2 py-1 ${
                  submission.videoDurationSec > 180
                    ? 'border-rose-500/25 bg-rose-500/10 text-rose-300'
                    : 'border-white/[0.08] bg-white/[0.04] text-zinc-300'
                }`}
              >
                Video {submission.videoDurationSec}s
              </span>
              <span
                className={`rounded-md border px-2 py-1 ${
                  !submission.hasScreenshotInQ1
                    ? 'border-rose-500/25 bg-rose-500/10 text-rose-300'
                    : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                }`}
              >
                Ảnh Câu 1: {submission.hasScreenshotInQ1 ? 'Có' : 'Thiếu'}
              </span>
              {submission.prototypeUrl ? (
                <a
                  href={submission.prototypeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-violet-400/30 bg-violet-500/15 px-2 py-1 font-medium text-violet-200 hover:bg-violet-500/25"
                >
                  Prototype <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <span className="rounded-md border border-rose-500/25 bg-rose-500/10 px-2 py-1 text-rose-300">
                  Thiếu Link Prototype
                </span>
              )}
              {submission.repoUrl ? (
                <a
                  href={submission.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-1 text-zinc-300 hover:bg-white/[0.08]"
                >
                  Repo <ExternalLink className="h-3 w-3" />
                </a>
              ) : null}
            </div>

            {activeQuote ? (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-violet-400/30 bg-violet-500/[0.12] px-3 py-1.5 text-xs text-violet-200">
                <span className="truncate">
                  Đang tô sáng trích dẫn: &ldquo;{activeQuote}&rdquo;
                </span>
                <button
                  type="button"
                  onClick={() => setActiveQuote(null)}
                  className="shrink-0 font-semibold text-violet-100 underline"
                >
                  Bỏ chọn
                </button>
              </div>
            ) : null}
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {submission.contentText ? (
              <div className="whitespace-pre-wrap text-sm leading-7 text-zinc-300">
                {renderHighlightedText(submission.contentText, activeQuote, highlightRef)}
              </div>
            ) : (
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 text-xs text-zinc-400">
                Bài nộp này được tải lên dưới dạng file PDF base64. AI sẽ đọc trực tiếp nội dung đa phương thức từ file PDF khi đánh giá.
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: 6-Criterion Evidence Copilot & Human Judge Controls */}
        <section className="space-y-4 lg:col-span-7">
          {!evaluation ? (
            <div className="rounded-2xl border border-violet-400/30 bg-violet-500/[0.08] p-4 text-xs text-zinc-200">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
                  <div>
                    <p className="font-semibold text-zinc-50">
                      Đội {submission.teamName} chưa chạy AI trích dẫn bằng chứng — bấm để phân tích ngay
                    </p>
                    <p className="mt-0.5 text-zinc-400">
                      Gemini 3.5 Flash-Lite sẽ trích xuất câu nguyên văn theo 6 tiêu chí để giám khảo đối chiếu, hoặc bạn vẫn có thể chấm điểm thủ công ngay bên dưới.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isEvaluating}
                  onClick={() => void handleRunAiEvaluation()}
                  className="jf-btn-ai inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs disabled:opacity-60"
                >
                  {isEvaluating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Đang phân tích...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-violet-300" />
                      <span>Chạy AI trích dẫn ngay</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : null}

          {/* 6 Rubric Criteria Cards */}
          <div className="space-y-3">
            {rubric.criteria.map((criterion, index) => {
              const evalItem = evaluation?.criteriaEvaluations.find(
                (e) => e.criterionId === criterion.id
              );
              const score = currentScores[criterion.id] ?? 3;
              const isExpanded = expandedIds[criterion.id] !== false;
              const weightedContribution = ((score / 5) * criterion.weight).toFixed(1);

              return (
                <div key={criterion.id} className="jf-card overflow-hidden rounded-2xl">
                  {/* Criterion Header + Tactile 1-5 Score Pills */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <button
                      type="button"
                      onClick={() => toggleCriterion(criterion.id)}
                      className="flex items-center gap-2.5 text-left"
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] font-mono text-xs font-semibold text-zinc-200">
                        {index + 1}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-zinc-50">
                            {criterion.name}
                          </span>
                          <span className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-zinc-400">
                            {criterion.weight}%
                          </span>
                          <span className="font-mono text-xs font-semibold tabular-nums text-emerald-300">
                            ({weightedContribution}/{criterion.weight}đ)
                          </span>
                        </div>
                        {evalItem ? (
                          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-violet-300/85">
                            AI gợi ý tham khảo: {evalItem.suggestedRange.min}–{evalItem.suggestedRange.max} / 5
                          </p>
                        ) : null}
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="ml-1 h-4 w-4 text-zinc-500" />
                      ) : (
                        <ChevronDown className="ml-1 h-4 w-4 text-zinc-500" />
                      )}
                    </button>

                    {/* Human Judge 1-5 Tactile Segmented Score Buttons */}
                    <div
                      className="flex items-center gap-1.5"
                      role="group"
                      aria-label={`Điểm ${criterion.name}`}
                    >
                      <span className="mr-1 text-[11px] font-medium text-zinc-400">Điểm GK:</span>
                      {[1, 2, 3, 4, 5].map((val) => {
                        const active = score === val;
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setJudgeScore(submission.id, criterion.id, val)}
                            className={`flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-semibold transition ${
                              active
                                ? 'bg-white text-zinc-950 shadow-[0_1px_3px_rgba(0,0,0,0.5)]'
                                : 'border border-white/[0.09] bg-white/[0.03] text-zinc-300 hover:border-white/[0.20] hover:bg-white/[0.08] hover:text-white'
                            }`}
                          >
                            {val}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Expanded Evidence Details */}
                  {isExpanded ? (
                    <div className="space-y-3 border-t border-white/[0.06] bg-[#0D0F14]/70 px-4 py-3.5 text-xs">
                      <div className="grid gap-2 rounded-xl border border-white/[0.06] bg-[#14161E] p-3 text-[11px] text-zinc-400 sm:grid-cols-3">
                        <div>
                          <strong className="text-rose-300">Mức 1:</strong> {criterion.level1}
                        </div>
                        <div>
                          <strong className="text-amber-300">Mức 3:</strong> {criterion.level3}
                        </div>
                        <div>
                          <strong className="text-emerald-300">Mức 5:</strong> {criterion.level5}
                        </div>
                      </div>

                      {evalItem ? (
                        <>
                          {/* Clickable Verbatim Evidence Quotes */}
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-medium tracking-wide text-zinc-400">
                              Trích dẫn nguyên văn từ bài nộp (bấm để tô sáng ở cột trái):
                            </p>
                            {evalItem.evidenceQuotes.length === 0 ? (
                              <p className="italic text-zinc-500">
                                Không tìm thấy câu trích dẫn trực tiếp cho tiêu chí này trong bài nộp.
                              </p>
                            ) : (
                              <div className="space-y-1.5">
                                {evalItem.evidenceQuotes.map((q, qIdx) => {
                                  const isHighlighted = activeQuote === q.quote;
                                  return (
                                    <button
                                      key={qIdx}
                                      type="button"
                                      onClick={() =>
                                        setActiveQuote(isHighlighted ? null : q.quote)
                                      }
                                      className={`flex w-full items-start gap-2 rounded-xl border p-2.5 text-left transition ${
                                        isHighlighted
                                          ? 'border-violet-400/70 bg-violet-500/20 text-white'
                                          : 'border-violet-400/25 bg-violet-500/[0.08] text-zinc-200 hover:border-violet-400/55 hover:bg-violet-500/[0.13]'
                                      }`}
                                    >
                                      <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" />
                                      <div>
                                        <span className="font-semibold text-violet-200">
                                          [{q.section}]
                                        </span>{' '}
                                        <span>&ldquo;{q.quote}&rdquo;</span>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {/* Strengths & Gaps */}
                          <div className="grid gap-2.5 sm:grid-cols-2">
                            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3">
                              <p className="font-semibold text-emerald-300">Điểm mạnh</p>
                              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-zinc-300">
                                {evalItem.strengths.map((s, idx) => (
                                  <li key={idx}>{s}</li>
                                ))}
                              </ul>
                            </div>
                            <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-3">
                              <p className="font-semibold text-amber-300">Lỗ hổng / Cần kiểm chứng</p>
                              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-zinc-300">
                                {evalItem.gaps.map((g, idx) => (
                                  <li key={idx}>{g}</li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          {/* Judge Guidance */}
                          <p className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-zinc-300">
                            <strong className="text-zinc-100">Gợi ý kiểm chứng cho giám khảo:</strong>{' '}
                            {evalItem.judgeGuidance}
                          </p>
                        </>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* Elevated Luminous Bottom Verdict Bar */}
          <div className="jf-card-elevated rounded-2xl border-violet-400/25 p-5 shadow-[0_0_32px_-12px_rgba(139,92,246,0.35)]">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <p className="text-[11px] font-medium tracking-[0.14em] text-zinc-400 uppercase">
                  Tổng điểm trọng số (Tính toán xác định)
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-bold tabular-nums text-white">
                    {weightedTotal100.toFixed(1)}
                  </span>
                  <span className="font-mono text-sm font-medium text-emerald-400">/ 100 điểm</span>
                </div>
              </div>

              {savedAt ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/[0.09] px-3 py-1 font-mono text-xs font-medium text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Đã lưu lúc {new Date(savedAt).toLocaleTimeString('vi-VN')}
                </span>
              ) : null}
            </div>

            <div className="mt-4 space-y-1.5">
              <label htmlFor="judge-notes" className="text-xs font-medium text-zinc-300">
                Nhận xét trực tiếp của Giám khảo (sẽ được phản ánh vào Thẻ phản hồi sinh viên)
              </label>
              <textarea
                id="judge-notes"
                rows={3}
                value={currentNotes}
                onChange={(e) => setJudgeNotes(submission.id, e.target.value)}
                placeholder="Nhập nhận xét nổi bật, điểm cộng hoặc lời khuyên từ giám khảo cho đội thi..."
                className="w-full rounded-xl border border-white/[0.10] bg-[#0B0C10] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-400/60 focus:outline-none"
              />
            </div>

            {saveToast ? (
              <p className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.09] px-3 py-2 text-xs font-medium text-emerald-300">
                {saveToast}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleSaveDecision}
                className="jf-btn-white inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm"
              >
                <Save className="h-4 w-4" />
                <span>Lưu quyết định giám khảo</span>
              </button>

              <button
                type="button"
                disabled={isGeneratingCard}
                onClick={() => void handleGenerateFeedbackCard()}
                className="jf-btn-ai inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isGeneratingCard ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>AI đang tạo Verified Feedback Card...</span>
                  </>
                ) : (
                  <>
                    <Award className="h-4 w-4 text-violet-300" />
                    <span>Xuất Verified Feedback Card</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
