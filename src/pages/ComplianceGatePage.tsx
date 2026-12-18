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
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#E85D3F]">
            <ShieldAlert className="h-3.5 w-3.5" />
            Bước 2 • Cổng Kiểm duyệt Quy chế (Compliance Gate)
          </div>
          <h2 className="text-2xl font-bold text-[#0F2942]">
            Danh sách Đội thi &amp; Phát hiện Vi phạm Quy chế
          </h2>
          <p className="max-w-2xl text-sm text-slate-600">
            Kết hợp kiểm tra metadata xác định (số trang A4, link prototype, ảnh chụp Câu 1, thời lượng video) với phân tích ngữ nghĩa của Gemini 3.5 Flash-Lite. AI chỉ cảnh báo kèm bằng chứng — không tự ý loại đội thi mù quáng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0F2942] hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm bài nộp mới</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('judging-copilot')}
            className="jf-btn-navy inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-xs"
          >
            <span>Sang Judging Copilot</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Tổng đội thi</p>
          <p className="mt-1 text-2xl font-bold text-[#0F2942]">{submissions.length}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
          <p className="text-xs font-medium text-emerald-700">Hợp lệ (PASS)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{stats.pass}</p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
          <p className="text-xs font-medium text-rose-700">Cần lưu ý / Lỗi (FAIL)</p>
          <p className="mt-1 text-2xl font-bold text-rose-700">{stats.fail + stats.warning}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-medium text-slate-600">Chưa chạy AI</p>
          <p className="mt-1 text-2xl font-bold text-slate-700">{stats.pending}</p>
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
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-slate-300"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-lg font-bold text-[#0F2942]">{sub.teamName}</h3>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                      {sub.direction}
                    </span>
                    <StatusBadge status={evaluation ? evaluation.overallStatus : 'PENDING'} size="md" />
                  </div>
                  <p className="text-sm font-medium text-slate-800">{sub.projectName}</p>
                  {sub.tagline ? <p className="text-xs text-slate-500">{sub.tagline}</p> : null}

                  {/* Metadata quick strip */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {sub.memberCount} thành viên
                    </span>
                    <span className={sub.pageCount > 1 ? 'font-semibold text-rose-600' : ''}>
                      Memo: {sub.pageCount} trang A4
                    </span>
                    <span className={sub.videoDurationSec > 180 ? 'font-semibold text-rose-600' : ''}>
                      Video: {sub.videoDurationSec}s
                    </span>
                    <span className={!sub.hasScreenshotInQ1 ? 'font-semibold text-rose-600' : ''}>
                      Ảnh Câu 1: {sub.hasScreenshotInQ1 ? 'Có' : 'Thiếu'}
                    </span>
                    {sub.prototypeUrl ? (
                      <a
                        href={sub.prototypeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#0F2942] underline"
                      >
                        Prototype <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="font-semibold text-rose-600">Thiếu Link Prototype</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={evaluatingId !== null}
                    onClick={() => void handleRunEvaluation(sub)}
                    className="jf-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-xs disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isRunning ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>AI đang kiểm tra &amp; trích dẫn...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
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
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F2942] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-50"
                  >
                    <span>Chấm bài này</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Compliance Issues Section (if evaluated) */}
              {evaluation ? (
                <div className="mt-5 border-t border-slate-100 pt-4">
                  {evaluation.issues.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-medium text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        Không phát hiện vi phạm quy chế. Đã trích xuất bằng chứng cho{' '}
                        <strong>{evaluation.criteriaEvaluations.length}</strong> tiêu chí — sẵn sàng cho giám khảo chấm điểm.
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs font-bold tracking-wide text-rose-700 uppercase">
                        Phát hiện {evaluation.issues.length} cảnh báo / vi phạm quy chế:
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {evaluation.issues.map((issue, idx) => (
                          <div
                            key={`${issue.ruleId}-${idx}`}
                            className={`rounded-xl border p-3 text-xs ${
                              issue.severity === 'FAIL'
                                ? 'border-rose-200 bg-rose-50/70 text-rose-900'
                                : 'border-amber-200 bg-amber-50/70 text-amber-900'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 font-bold">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                {issue.ruleTitle}
                              </span>
                              <span className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                                {issue.severity}
                              </span>
                            </div>
                            <p className="mt-1">{issue.reason}</p>
                            {issue.evidenceQuote ? (
                              <p className="mt-1.5 rounded bg-white/70 px-2 py-1 font-mono text-[11px] text-slate-700">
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

      {/* Add Custom Submission Modal */}
      {showAddModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-submission-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 id="add-submission-title" className="text-lg font-bold text-[#0F2942]">
                Thêm bài nộp mới để kiểm tra AI
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleAddCustomSubmission(e)} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Tên đội thi *</label>
                  <input
                    type="text"
                    required
                    value={customTeamName}
                    onChange={(e) => setCustomTeamName(e.target.value)}
                    placeholder="VD: Team NovaAI"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2942] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Tên dự án *</label>
                  <input
                    type="text"
                    required
                    value={customProjectName}
                    onChange={(e) => setCustomProjectName(e.target.value)}
                    placeholder="VD: Hustly Mentor Match"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2942] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Hướng</label>
                  <select
                    value={customDirection}
                    onChange={(e) => setCustomDirection(e.target.value as SolutionDirection)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                  >
                    <option value="Enhance">Enhance</option>
                    <option value="Expand">Expand</option>
                    <option value="Pivot">Pivot</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Số TV</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={customMemberCount}
                    onChange={(e) => setCustomMemberCount(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Số trang A4</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={customPageCount}
                    onChange={(e) => setCustomPageCount(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Video (giây)</label>
                  <input
                    type="number"
                    min={0}
                    max={600}
                    value={customVideoSec}
                    onChange={(e) => setCustomVideoSec(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Link Prototype</label>
                  <input
                    type="text"
                    value={customPrototypeUrl}
                    onChange={(e) => setCustomPrototypeUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={customHasScreenshot}
                      onChange={(e) => setCustomHasScreenshot(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    Có ảnh chụp màn hình sản phẩm thật ở Câu 1
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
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
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <FileUp className="h-3.5 w-3.5" />
                    {customPdfFile ? customPdfFile.name : 'Chọn file PDF'}
                  </button>
                  {customPdfFile ? (
                    <button
                      type="button"
                      onClick={() => setCustomPdfFile(null)}
                      className="text-xs text-rose-600 hover:underline"
                    >
                      Bỏ file
                    </button>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Nội dung Founder Memo (Text)
                </label>
                <textarea
                  rows={5}
                  value={customContentText}
                  onChange={(e) => setCustomContentText(e.target.value)}
                  placeholder="Dán nội dung Founder Memo của đội thi..."
                  className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-[#0F2942] focus:outline-none"
                />
              </div>

              {modalError ? (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {modalError}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="jf-btn-navy rounded-xl px-4 py-2 text-xs font-semibold"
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
