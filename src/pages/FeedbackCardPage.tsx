import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  GraduationCap,
  Lightbulb,
  Loader2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { PUBLIC_COMPETITION_CATALOG } from '../data/demoData.ts';
import {
  buildDefaultScoresForRubric,
  useJudgeFlow,
} from '../context/JudgeFlowContext.tsx';
import { FrontendApiError, generateFeedback } from '../services/api.ts';
import { RadarChartSvg } from '../components/RadarChartSvg.tsx';
import { ErrorBanner, type UiErrorState } from '../components/ErrorBanner.tsx';
import { TelemetryBadge } from '../components/TelemetryBadge.tsx';
import type { AiTelemetryMeta, SubmissionEvaluation } from '../types/judgeflow.ts';

export function FeedbackCardPage() {
  const {
    rubric,
    submissions,
    selectedSubmissionId,
    setSelectedSubmissionId,
    evaluationsBySubmissionId,
    judgeScoresBySubmissionId,
    judgeNotesBySubmissionId,
    feedbackCardsBySubmissionId,
    setFeedbackCardForSubmission,
    setActiveTab,
    setLatestTelemetry,
  } = useJudgeFlow();

  const submission =
    submissions.find((s) => s.id === selectedSubmissionId) ?? submissions[0];
  const card = submission ? feedbackCardsBySubmissionId[submission.id] : undefined;

  const cardRef = useRef<HTMLDivElement | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [error, setError] = useState<UiErrorState | null>(null);
  const [localMeta, setLocalMeta] = useState<AiTelemetryMeta | null>(null);

  if (!submission) {
    return null;
  }

  async function handleGenerateFromHere() {
    setError(null);
    setIsGenerating(true);

    const existingEval = evaluationsBySubmissionId[submission.id];
    const scores =
      judgeScoresBySubmissionId[submission.id] ??
      buildDefaultScoresForRubric(rubric, existingEval);

    const evalPayload: SubmissionEvaluation = existingEval ?? {
      overallStatus: 'PASS',
      issues: [],
      criteriaEvaluations: rubric.criteria.map((c) => ({
        criterionId: c.id,
        criterionName: c.name,
        weight: c.weight,
        evidenceQuotes: [],
        strengths: ['Đánh giá trực tiếp từ giám khảo.'],
        gaps: ['Xem chi tiết điểm số từng tiêu chí.'],
        suggestedRange: { min: scores[c.id] ?? 3, max: scores[c.id] ?? 3 },
        judgeGuidance: 'Đánh giá trực tiếp bởi giám khảo.',
      })),
    };

    try {
      const res = await generateFeedback({
        rubric,
        submission,
        evaluation: evalPayload,
        judgeScores: scores,
        judgeNotes: judgeNotesBySubmissionId[submission.id],
      });
      setFeedbackCardForSubmission(submission.id, res.feedbackCard);
      setLocalMeta(res.meta);
      setLatestTelemetry(res.meta);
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
      setIsGenerating(false);
    }
  }

  async function handleExportPng() {
    if (!cardRef.current || !card) return;
    setIsExporting(true);
    setExportNotice(null);
    setError(null);

    try {
      const node = cardRef.current;
      const rect = node.getBoundingClientRect();
      const width = Math.ceil(node.scrollWidth || rect.width);
      const height = Math.ceil(node.scrollHeight || rect.height);

      const dataUrl = await toPng(node, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: '#ffffff',
        width,
        height,
        canvasWidth: width * 2,
        canvasHeight: height * 2,
        style: {
          margin: '0',
          maxWidth: 'none',
          width: `${width}px`,
          height: `${height}px`,
          transform: 'none',
        },
      });
      const slug = card.teamName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const link = document.createElement('a');
      link.download = `judgeflow-verified-card-${slug || 'team'}.png`;
      link.href = dataUrl;
      link.click();
      setExportNotice('Đã xuất thành công ảnh PNG sắc nét (2x pixelRatio) sẵn sàng chia sẻ lên LinkedIn/Facebook.');
    } catch (err) {
      setError({
        code: 'PNG_EXPORT_ERROR',
        message:
          err instanceof Error
            ? `Không thể xuất PNG: ${err.message}`
            : 'Không thể xuất ảnh PNG từ thẻ phản hồi.',
      });
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Student Portal Perspective Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-[#0F2942] to-[#1E3A5F] p-6 text-white shadow-sm">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-orange-200">
            <GraduationCap className="h-3.5 w-3.5" />
            Bước 4 • Cổng Sinh viên (Student Verified Feedback Card)
          </div>
          <h2 className="text-2xl font-bold">
            Thẻ Phản hồi Năng lực Xác thực &amp; Gợi ý Cuộc thi Kế tiếp
          </h2>
          <p className="max-w-2xl text-sm text-slate-200">
            Biến điểm chấm và nhận xét của giám khảo thành tài sản năng lực có thể tải ảnh PNG chia sẻ lên LinkedIn/CV, giúp 100% đội thi nhận được giá trị ngay cả khi chưa đạt giải cao nhất.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('judging-copilot')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại Judging Copilot
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('six-month-vision')}
            className="jf-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-xs"
          >
            <span>Xem Tầm nhìn 6 tháng</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Team Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Chọn đội thi:</span>
          {submissions.map((item) => {
            const active = item.id === submission.id;
            const hasCard = Boolean(feedbackCardsBySubmissionId[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedSubmissionId(item.id);
                  setError(null);
                  setExportNotice(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-[#0F2942] bg-[#0F2942] text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{item.teamName}</span>
                {hasCard ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : null}
              </button>
            );
          })}
        </div>

        {card ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => void handleGenerateFromHere()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {isGenerating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-[#E85D3F]" />
              )}
              Tạo lại bằng AI
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={() => void handleExportPng()}
              className="jf-btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold shadow-xs disabled:opacity-60"
            >
              {isExporting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Đang xuất PNG...</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  <span>Tải thẻ phản hồi (PNG)</span>
                </>
              )}
            </button>
          </div>
        ) : null}
      </div>

      {localMeta ? <TelemetryBadge meta={localMeta} label="Generate Feedback Card" /> : null}

      {error ? (
        <ErrorBanner
          error={error}
          onRetry={() => void handleGenerateFromHere()}
          onDismiss={() => setError(null)}
        />
      ) : null}

      {exportNotice ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {exportNotice}
        </div>
      ) : null}

      {/* Empty State -> 1-Click Generate right here */}
      {!card ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <Award className="mx-auto h-12 w-12 text-[#E85D3F]" />
          <h3 className="mt-3 text-lg font-bold text-[#0F2942]">
            Chưa có Verified Feedback Card cho đội {submission.teamName}
          </h3>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-600">
            Bạn có thể tạo ngay Thẻ phản hồi năng lực bằng Gemini 3.5 Flash-Lite dựa trên điểm số hiện tại của giám khảo, hoặc quay lại Bước 3 để tinh chỉnh điểm 1–5 trước.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('judging-copilot')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F2942] hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Chấm điểm ở Bước 3
            </button>
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => void handleGenerateFromHere()}
              className="jf-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-xs disabled:opacity-60"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang gọi Gemini 3.5 Flash-Lite...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Tạo Verified Feedback Card bằng AI</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* EXPORTABLE VERIFIED FEEDBACK CARD CONTAINER (outer wrapper owns mx-auto; cardRef has zero outer margin) */}
          <div className="mx-auto max-w-4xl">
            <div
              ref={cardRef}
              className="box-border w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md"
            >
              {/* Card Top Branded Header */}
              <div className="bg-gradient-to-r from-[#0F2942] via-[#173554] to-[#1E3A5F] px-8 py-6 text-white">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-bold tracking-wide text-emerald-300 uppercase">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified Student Feedback Card
                    </div>
                    <h3 className="break-words text-2xl font-extrabold tracking-tight">
                      {card.teamName} — {card.projectName}
                    </h3>
                  <p className="text-xs text-slate-300">
                    Cuộc thi: <strong className="text-white">{card.competitionName}</strong> • Ngày phát hành:{' '}
                    {new Date(card.issuedAt).toLocaleDateString('vi-VN')}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-center backdrop-blur-xs">
                  <p className="text-[11px] font-semibold tracking-wider text-orange-200 uppercase">
                    Điểm Xác thực
                  </p>
                  <p className="mt-0.5 text-3xl font-black text-white">
                    {card.totalScore100.toFixed(1)}
                    <span className="text-sm font-semibold text-slate-300">/100</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Card Body: Radar Chart + Summary + Badges + Strengths/Improvements */}
            <div className="grid gap-8 p-8 md:grid-cols-12">
              {/* Left: Crisp 6-Axis SVG Radar Chart */}
              <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-slate-50/70 p-3 md:col-span-5">
                <p className="mb-1 text-xs font-bold tracking-wide text-[#0F2942] uppercase">
                  Hồ sơ Năng lực 6 Tiêu chí
                </p>
                <RadarChartSvg items={card.criterionScores} />
              </div>

              {/* Right: Summary, Badges, 2 Strengths & 2 Improvements */}
              <div className="space-y-5 md:col-span-7">
                <div>
                  <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                    Tổng kết từ Hội đồng Giám khảo
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                    {card.overallSummary}
                  </p>
                </div>

                {/* Verified Skill Badges */}
                <div>
                  <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                    Verified Skill Badges
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {card.verifiedBadges.map((badge, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-full border border-[#0F2942]/15 bg-[#0F2942]/[0.06] px-3 py-1 text-xs font-bold text-[#0F2942]"
                      >
                        <Award className="h-3.5 w-3.5 text-[#E85D3F]" />
                        {badge}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Exactly 2 Top Strengths & 2 Actionable Improvements */}
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                      <TrendingUp className="h-4 w-4" />
                      <span>2 Điểm mạnh nổi bật</span>
                    </div>
                    <ul className="mt-2 space-y-2 text-xs leading-relaxed text-emerald-950">
                      {card.topStrengths.map((str, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="mt-0.5 font-bold text-emerald-700">{idx + 1}.</span>
                          <span>{str}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-orange-200 bg-orange-50/60 p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#C2410C]">
                      <Lightbulb className="h-4 w-4" />
                      <span>2 Gợi ý cải thiện thực tế</span>
                    </div>
                    <ul className="mt-2 space-y-2 text-xs leading-relaxed text-slate-800">
                      {card.actionableImprovements.map((imp, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="mt-0.5 font-bold text-[#E85D3F]">{idx + 1}.</span>
                          <span>{imp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Card Branding Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-8 py-3.5 text-xs text-slate-500">
              <span className="font-bold text-[#0F2942]">
                Verified by JudgeFlow AI × hustlyspace
              </span>
              <span>
                Human-in-the-Loop Evaluation • Mã bài nộp: <code className="font-mono">{card.submissionId}</code>
              </span>
            </div>
            </div>
          </div>

          {/* Recommended Next Competitions Section */}
          <section className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-[#E85D3F]" />
              <h3 className="text-lg font-bold text-[#0F2942]">
                Cuộc thi phù hợp tiếp theo trên hustlyspace
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Được cá nhân hóa từ hồ sơ năng lực 6 tiêu chí của đội {card.teamName} để giữ chân sinh viên tiếp tục hành trình thi đấu.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {card.nextCompetitions.map((comp) => {
                const catalogEntry = PUBLIC_COMPETITION_CATALOG.find(
                  (c) => c.id === comp.competitionId
                );
                const compUrl = catalogEntry?.url ?? 'https://hustly.space';
                return (
                  <div
                    key={comp.competitionId}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#0F2942] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          {comp.category}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500">
                          {comp.timeline}
                        </span>
                      </div>
                      <h4 className="mt-2.5 text-sm font-bold text-[#0F2942]">{comp.name}</h4>
                      <p className="text-xs text-slate-500">{comp.organizer}</p>
                      <p className="mt-2 text-xs leading-relaxed text-slate-700">
                        <strong>Lý do phù hợp:</strong> {comp.fitReason}
                      </p>
                    </div>

                    <div className="mt-4 pt-2">
                      <a
                        href={compUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E85D3F] hover:underline"
                      >
                        <span>Khám phá cuộc thi trên hustlyspace</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
