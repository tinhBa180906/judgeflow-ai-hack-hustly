import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  FileUp,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useJudgeFlow } from '../context/JudgeFlowContext.tsx';
import { evaluateSubmission, fileToBase64, FrontendApiError } from '../services/api.ts';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { ErrorBanner, type UiErrorState } from '../components/ErrorBanner.tsx';
import { TelemetryBadge } from '../components/TelemetryBadge.tsx';
import type { AiTelemetryMeta, SolutionDirection, Submission } from '../types/judgeflow.ts';

export function ComplianceGatePage() {
  const {
    rubric,
    submissions,
    evaluationsBySubmissionId,
    setEvaluationForSubmission,
    addSubmission,
    setSelectedSubmissionId,
    setActiveTab,
    setLatestTelemetry,
  } = useJudgeFlow();

  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [error, setError] = useState<UiErrorState | null>(null);
  const [lastTriedId, setLastTriedId] = useState<string | null>(null);
  const [localMeta, setLocalMeta] = useState<AiTelemetryMeta | null>(null);

  // Custom submission modal state
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [customTeamName, setCustomTeamName] = useState<string>('');
  const [customProjectName, setCustomProjectName] = useState<string>('');
  const [customDirection, setCustomDirection] = useState<SolutionDirection>('Enhance');
  const [customMemberCount, setCustomMemberCount] = useState<number>(3);
  const [customPrototypeUrl, setCustomPrototypeUrl] = useState<string>('https://');
  const [customVideoSec, setCustomVideoSec] = useState<number>(150);
  const [customPageCount, setCustomPageCount] = useState<number>(1);
  const [customHasScreenshot, setCustomHasScreenshot] = useState<boolean>(true);
  const [customContentText, setCustomContentText] = useState<string>('');
  const [customPdfFile, setCustomPdfFile] = useState<File | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  const stats = submissions.reduce(
    (acc, sub) => {
      const ev = evaluationsBySubmissionId[sub.id];
      if (!ev) acc.pending += 1;
      else if (ev.overallStatus === 'PASS') acc.pass += 1;
      else if (ev.overallStatus === 'WARNING') acc.warning += 1;
      else acc.fail += 1;
      return acc;
    },
    { pass: 0, warning: 0, fail: 0, pending: 0 }
  );

  async function handleRunEvaluation(submission: Submission) {
    setError(null);
    setLastTriedId(submission.id);
    setEvaluatingId(submission.id);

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
      setEvaluatingId(null);
    }
  }

  function handleJumpToJudging(submissionId: string) {
    setSelectedSubmissionId(submissionId);
    setActiveTab('judging-copilot');
  }

  function handleCustomPdfChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setModalError(null);
    if (!file) {
      setCustomPdfFile(null);
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setModalError('Vui lòng chọn file định dạng PDF (.pdf).');
      setCustomPdfFile(null);
      return;
    }
    setCustomPdfFile(file);
  }

  async function handleAddCustomSubmission(e: FormEvent) {
    e.preventDefault();
    setModalError(null);

    if (!customTeamName.trim() || !customProjectName.trim()) {
      setModalError('Vui lòng nhập Tên đội thi và Tên dự án.');
      return;
    }
    if (!customPdfFile && customContentText.trim().length === 0) {
      setModalError('Vui lòng tải lên PDF bài nộp hoặc dán nội dung Founder Memo.');
      return;
    }

    let pdfBase64: string | undefined;
    if (customPdfFile) {
      try {
        pdfBase64 = await fileToBase64(customPdfFile);
      } catch (err) {
        setModalError(err instanceof Error ? err.message : 'Lỗi đọc file PDF.');
        return;
      }
    }

    const newSub: Submission = {
      id: `sub-custom-${Date.now()}`,
      teamName: customTeamName.trim(),
      projectName: customProjectName.trim(),
      direction: customDirection,
      memberCount: customMemberCount,
      prototypeUrl: customPrototypeUrl.trim() === 'https://' ? '' : customPrototypeUrl.trim(),
      videoDurationSec: customVideoSec,
      pageCount: customPageCount,
      hasScreenshotInQ1: customHasScreenshot,
      contentText: customContentText.trim() || undefined,
      pdfBase64,
      tagline: customPdfFile ? `Bài nộp tùy chỉnh (PDF: ${customPdfFile.name})` : 'Bài nộp tùy chỉnh (Text)',
    };

    addSubmission(newSub);
    setShowAddModal(false);
    setCustomTeamName('');
    setCustomProjectName('');
    setCustomContentText('');
    setCustomPdfFile(null);
  }

  const lastTriedSubmission = submissions.find((s) => s.id === lastTriedId) ?? null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="jf-card flex flex-wrap items-start justify-between gap-4 rounded-2xl p-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/[0.10] px-3 py-1 text-[11px] font-medium tracking-wide text-violet-300">
            <ShieldAlert className="h-3.5 w-3.5" />
            Bước 2 • Cổng Kiểm duyệt Quy chế (Compliance Gate)
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-50">
            Danh sách Đội thi &amp; Phát hiện Vi phạm Quy chế
          </h2>
          <p className="max-w-2xl text-sm text-zinc-400">
            Kết hợp kiểm tra metadata xác định (số trang A4, link prototype, ảnh chụp Câu 1, thời lượng video) với phân tích ngữ nghĩa của Gemini 3.5 Flash-Lite. AI chỉ cảnh báo kèm bằng chứng — không tự ý loại đội thi mù quáng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="jf-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm bài nộp mới</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('judging-copilot')}
            className="jf-btn-white inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm"
          >
            <span>Sang Judging Copilot</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 4 Dark Bento KPI Stat Tiles (inspired by hustlyspace Overview metrics) */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="jf-card relative overflow-hidden rounded-2xl p-4">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          <p className="text-[11px] font-medium tracking-[0.14em] text-zinc-400 uppercase">
            Tổng đội thi
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-zinc-50">
            {submissions.length}
          </p>
        </div>
        <div className="jf-card relative overflow-hidden rounded-2xl p-4">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent" />
          <p className="text-[11px] font-medium tracking-[0.14em] text-emerald-400/80 uppercase">
            Hợp lệ (PASS)
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-emerald-300">
            {stats.pass}
          </p>
        </div>
        <div className="jf-card relative overflow-hidden rounded-2xl p-4">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-rose-400/50 to-transparent" />
          <p className="text-[11px] font-medium tracking-[0.14em] text-rose-400/80 uppercase">
            Cần lưu ý / FAIL
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-rose-300">
            {stats.fail + stats.warning}
          </p>
        </div>
        <div className="jf-card relative overflow-hidden rounded-2xl p-4">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/40 to-transparent" />
          <p className="text-[11px] font-medium tracking-[0.14em] text-zinc-400 uppercase">
            Chưa chạy AI
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-zinc-300">
            {stats.pending}
          </p>
        </div>
      </div>

      {localMeta ? <TelemetryBadge meta={localMeta} label="Evaluate Submission" /> : null}

      {error ? (
        <ErrorBanner
          error={error}
          onRetry={lastTriedSubmission ? () => void handleRunEvaluation(lastTriedSubmission) : undefined}
          onDismiss={() => setError(null)}
        />
      ) : null}

      {/* Submission Cards */}
      <div className="space-y-4">
        {submissions.map((sub) => {
          const evaluation = evaluationsBySubmissionId[sub.id];
          const isRunning = evaluatingId === sub.id;

          return (
            <article
              key={sub.id}
              className="jf-card rounded-2xl p-6 transition hover:border-white/[0.15]"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-lg font-semibold tracking-tight text-zinc-50">
                      {sub.teamName}
                    </h3>
                    <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-300">
                      {sub.direction}
                    </span>
                    <StatusBadge status={evaluation ? evaluation.overallStatus : 'PENDING'} size="md" />
                  </div>
                  <p className="text-sm font-medium text-zinc-200">{sub.projectName}</p>
                  {sub.tagline ? <p className="text-xs text-zinc-400">{sub.tagline}</p> : null}

                  {/* Metadata quick strip */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 font-mono text-[11px] tabular-nums text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-zinc-500" />
                      {sub.memberCount} thành viên
                    </span>
                    <span className={sub.pageCount > 1 ? 'font-semibold text-rose-300' : ''}>
                      Memo: {sub.pageCount} trang A4
                    </span>
                    <span className={sub.videoDurationSec > 180 ? 'font-semibold text-rose-300' : ''}>
                      Video: {sub.videoDurationSec}s
                    </span>
                    <span className={!sub.hasScreenshotInQ1 ? 'font-semibold text-rose-300' : 'text-emerald-300/90'}>
                      Ảnh Câu 1: {sub.hasScreenshotInQ1 ? 'Có' : 'Thiếu'}
                    </span>
                    {sub.prototypeUrl ? (
                      <a
                        href={sub.prototypeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-violet-300 underline decoration-violet-400/40 underline-offset-2 hover:text-violet-200"
                      >
                        Prototype <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="font-semibold text-rose-300">Thiếu Link Prototype</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={evaluatingId !== null}
                    onClick={() => void handleRunEvaluation(sub)}
                    className="jf-btn-ai inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isRunning ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>AI đang kiểm tra &amp; trích dẫn...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 text-violet-300" />
                        <span>
                          {evaluation
                            ? 'Chạy lại AI Kiểm tra'
                            : 'Chạy AI Kiểm tra & Trích dẫn Bằng chứng'}
                        </span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleJumpToJudging(sub.id)}
                    className="jf-btn-white inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
                  >
                    <span>Chấm bài này</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Compliance Issues Section (if evaluated) */}
              {evaluation ? (
                <div className="mt-5 border-t border-white/[0.07] pt-4">
                  {evaluation.issues.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.08] px-4 py-2.5 text-xs font-medium text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      <span>
                        Không phát hiện vi phạm quy chế. Đã trích xuất bằng chứng cho{' '}
                        <strong className="font-mono text-emerald-200">
                          {evaluation.criteriaEvaluations.length}
                        </strong>{' '}
                        tiêu chí — sẵn sàng cho giám khảo chấm điểm.
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <p className="text-[11px] font-medium tracking-[0.14em] text-rose-300 uppercase">
                        Phát hiện {evaluation.issues.length} cảnh báo / vi phạm quy chế:
                      </p>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {evaluation.issues.map((issue, idx) => (
                          <div
                            key={`${issue.ruleId}-${idx}`}
                            className={`rounded-xl border p-3.5 text-xs ${
                              issue.severity === 'FAIL'
                                ? 'border-rose-500/25 bg-rose-500/[0.07] text-rose-100'
                                : 'border-amber-500/25 bg-amber-500/[0.07] text-amber-100'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-semibold">
                                <AlertTriangle
                                  className={`h-3.5 w-3.5 ${
                                    issue.severity === 'FAIL' ? 'text-rose-400' : 'text-amber-400'
                                  }`}
                                />
                                {issue.ruleTitle}
                              </span>
                              <span
                                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                  issue.severity === 'FAIL'
                                    ? 'border-rose-500/30 bg-rose-500/15 text-rose-300'
                                    : 'border-amber-500/30 bg-amber-500/15 text-amber-300'
                                }`}
                              >
                                {issue.severity}
                              </span>
                            </div>
                            <p className="mt-1.5 leading-relaxed text-zinc-200">{issue.reason}</p>
                            {issue.evidenceQuote ? (
                              <p className="mt-2 rounded-lg border border-white/[0.06] bg-[#0B0C10]/80 px-2.5 py-1.5 font-mono text-[11px] text-zinc-300">
                                Bằng chứng: &ldquo;{issue.evidenceQuote}&rdquo;
                              </p>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      {/* Add Custom Submission Dark Modal */}
      {showAddModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-submission-title"
        >
          <div className="jf-card-elevated max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <h3 id="add-submission-title" className="text-lg font-semibold text-zinc-50">
                Thêm bài nộp mới để kiểm tra AI
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleAddCustomSubmission(e)} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-zinc-300">Tên đội thi *</label>
                  <input
                    type="text"
                    required
                    value={customTeamName}
                    onChange={(e) => setCustomTeamName(e.target.value)}
                    placeholder="VD: Team NovaAI"
                    className="mt-1 w-full rounded-xl border border-white/[0.10] bg-[#0B0C10] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-400/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-300">Tên dự án *</label>
                  <input
                    type="text"
                    required
                    value={customProjectName}
                    onChange={(e) => setCustomProjectName(e.target.value)}
                    placeholder="VD: Hustly Mentor Match"
                    className="mt-1 w-full rounded-xl border border-white/[0.10] bg-[#0B0C10] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-400/60 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="text-xs font-medium text-zinc-300">Hướng</label>
                  <select
                    value={customDirection}
                    onChange={(e) => setCustomDirection(e.target.value as SolutionDirection)}
                    className="mt-1 w-full rounded-xl border border-white/[0.10] bg-[#0B0C10] px-2.5 py-2 text-sm text-zinc-100 focus:border-violet-400/60 focus:outline-none"
                  >
                    <option value="Enhance">Enhance</option>
                    <option value="Expand">Expand</option>
                    <option value="Pivot">Pivot</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-300">Số TV</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={customMemberCount}
                    onChange={(e) => setCustomMemberCount(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-white/[0.10] bg-[#0B0C10] px-2.5 py-2 font-mono text-sm text-zinc-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-300">Số trang A4</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={customPageCount}
                    onChange={(e) => setCustomPageCount(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-white/[0.10] bg-[#0B0C10] px-2.5 py-2 font-mono text-sm text-zinc-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-300">Video (giây)</label>
                  <input
                    type="number"
                    min={0}
                    max={600}
                    value={customVideoSec}
                    onChange={(e) => setCustomVideoSec(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-white/[0.10] bg-[#0B0C10] px-2.5 py-2 font-mono text-sm text-zinc-100"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-zinc-300">Link Prototype</label>
                  <input
                    type="text"
                    value={customPrototypeUrl}
                    onChange={(e) => setCustomPrototypeUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1 w-full rounded-xl border border-white/[0.10] bg-[#0B0C10] px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-300">
                    <input
                      type="checkbox"
                      checked={customHasScreenshot}
                      onChange={(e) => setCustomHasScreenshot(e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-[#0B0C10] accent-violet-500"
                    />
                    Có ảnh chụp màn hình sản phẩm thật ở Câu 1
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">
                  Tải PDF bài nộp (≤ 3.5 MB) — tùy chọn
                </label>
                <div className="flex items-center gap-3">
                  <input
                    ref={pdfInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleCustomPdfChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => pdfInputRef.current?.click()}
                    className="jf-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
                  >
                    <FileUp className="h-3.5 w-3.5 text-violet-300" />
                    {customPdfFile ? customPdfFile.name : 'Chọn file PDF'}
                  </button>
                  {customPdfFile ? (
                    <button
                      type="button"
                      onClick={() => setCustomPdfFile(null)}
                      className="text-xs text-rose-400 hover:underline"
                    >
                      Bỏ file
                    </button>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-300">
                  Nội dung Founder Memo (Text)
                </label>
                <textarea
                  rows={5}
                  value={customContentText}
                  onChange={(e) => setCustomContentText(e.target.value)}
                  placeholder="Dán nội dung Founder Memo của đội thi..."
                  className="mt-1 w-full rounded-xl border border-white/[0.10] bg-[#0B0C10] p-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-400/60 focus:outline-none"
                />
              </div>

              {modalError ? (
                <p className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300">
                  {modalError}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="jf-btn-ghost rounded-xl px-4 py-2 text-xs font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="jf-btn-white rounded-xl px-4 py-2 text-xs"
                >
                  Lưu bài nộp vào danh sách
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
