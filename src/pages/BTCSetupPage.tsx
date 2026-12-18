import { useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  FileUp,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { OFFICIAL_HACK_HUSTLY_RUBRIC } from '../data/demoData.ts';
import { useJudgeFlow } from '../context/JudgeFlowContext.tsx';
import { extractRubric, fileToBase64, FrontendApiError } from '../services/api.ts';
import { ErrorBanner, type UiErrorState } from '../components/ErrorBanner.tsx';
import { TelemetryBadge } from '../components/TelemetryBadge.tsx';
import type { AiTelemetryMeta, RubricCriterion } from '../types/judgeflow.ts';

const SAMPLE_BOOKLET_SNIPPET = `THỂ LỆ CUỘC THI HACK@HUSTLY 2026 — hustlyspace
Quy định bắt buộc: Đội 2–3 thành viên; link prototype ở dòng 1 Founder Memo; Founder Memo tối đa 1 trang A4 đủ 5 câu hỏi và có ảnh chụp sản phẩm thật ở Câu 1; video demo tối đa 3 phút; chọn 1 trong 3 hướng (Enhance/Expand/Pivot) và dùng AI thực chất; không dùng dữ liệu cá nhân thật của người dùng hustlyspace.
Tiêu chí chấm điểm (100%): Tính thực tế (25%), Insight (20%), Tầm nhìn (20%), Sáng tạo (15%), Hiểu sản phẩm (10%), Prototype & AI (10%).`;

export function BTCSetupPage() {
  const {
    rubric,
    rubricSourceLabel,
    setRubricWithSource,
    setActiveTab,
    setLatestTelemetry,
  } = useJudgeFlow();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState<string>('');
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [error, setError] = useState<UiErrorState | null>(null);
  const [localMeta, setLocalMeta] = useState<AiTelemetryMeta | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const totalWeight = rubric.criteria.reduce((sum, c) => sum + c.weight, 0);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setError(null);
    setNotice(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError({
        code: 'INVALID_FILE_TYPE',
        message: 'Vui lòng chọn file định dạng PDF (.pdf) hoặc dán nội dung thể lệ vào ô văn bản.',
      });
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  }

  function handleLoadOfficialRubric() {
    setError(null);
    setRubricWithSource(
      OFFICIAL_HACK_HUSTLY_RUBRIC,
      'HACK@HUSTLY 2026 Official Rubric (1-Click Demo)'
    );
    setNotice('Đã nạp bộ Rubric & 6 quy định chính thức của HACK@HUSTLY 2026.');
  }

  async function handleExtractWithAI() {
    setError(null);
    setNotice(null);

    if (!selectedFile && pastedText.trim().length === 0) {
      setError({
        code: 'VALIDATION_ERROR',
        message:
          'Vui lòng tải lên file PDF thể lệ (≤ 3.5 MB) hoặc dán văn bản thể lệ trước khi gọi AI trích xuất.',
      });
      return;
    }

    setIsExtracting(true);
    try {
      let pdfBase64: string | undefined;
      if (selectedFile) {
        pdfBase64 = await fileToBase64(selectedFile);
      }

      const response = await extractRubric({
        pdfBase64,
        mimeType: pdfBase64 ? 'application/pdf' : undefined,
        text: pastedText.trim().length > 0 ? pastedText.trim() : undefined,
        fileName: selectedFile?.name,
      });

      setRubricWithSource(
        response.rubric,
        selectedFile ? `AI Extracted: ${selectedFile.name}` : 'AI Extracted từ văn bản thể lệ'
      );
      setLocalMeta(response.meta);
      setLatestTelemetry(response.meta);
      setNotice('AI đã trích xuất xong Rubric & Quy định bắt buộc. BTC có thể rà soát và tinh chỉnh trực tiếp bên dưới.');
    } catch (err) {
      if (err instanceof FrontendApiError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({
          code: 'NETWORK_ERROR',
          message: err instanceof Error ? err.message : 'Không thể kết nối đến /api/extract-rubric.',
        });
      }
    } finally {
      setIsExtracting(false);
    }
  }

  function handleCriterionUpdate(
    criterionId: string,
    field: keyof Pick<RubricCriterion, 'name' | 'weight' | 'level1' | 'level3' | 'level5'>,
    value: string
  ) {
    const updatedCriteria = rubric.criteria.map((c) => {
      if (c.id !== criterionId) return c;
      if (field === 'weight') {
        const parsed = Number(value);
        return { ...c, weight: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0 };
      }
      return { ...c, [field]: value };
    });
    setRubricWithSource(
      { ...rubric, criteria: updatedCriteria },
      `${rubricSourceLabel.replace(' (Edited)', '')} (Edited)`
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="jf-card flex flex-wrap items-start justify-between gap-4 rounded-2xl p-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/[0.10] px-3 py-1 text-[11px] font-medium tracking-wide text-violet-300">
            <BookOpen className="h-3.5 w-3.5" />
            Bước 1 • Thiết lập Cuộc thi (BTC Setup)
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-50">
            Trích xuất Rubric &amp; Quy chế từ Thể lệ PDF
          </h2>
          <p className="max-w-2xl text-sm text-zinc-400">
            Tải lên file PDF đề bài hoặc dán thể lệ để Gemini 3.5 Flash-Lite tự động cấu trúc hóa bảng tiêu chí chấm điểm (tổng 100%) và bộ quy tắc Compliance Gate. Hoặc dùng 1-Click Demo cho HACK@HUSTLY 2026.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('compliance-gate')}
          className="jf-btn-white inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm"
        >
          <span>Sang Compliance Gate</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Top Grid: PDF/Text Input + Competition Overview & Mandatory Rules */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="jf-card space-y-4 rounded-2xl p-6 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-zinc-100">Nguồn thể lệ cuộc thi</h3>
            <button
              type="button"
              onClick={handleLoadOfficialRubric}
              className="jf-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              1-Click Nạp Rubric Chính thức
            </button>
          </div>

          {/* Sleek Dark Dropzone mirroring hustlyspace "Drop a file here to auto-fill" */}
          <div className="rounded-xl border border-dashed border-white/[0.14] bg-white/[0.02] p-5 text-center transition hover:border-violet-400/40 hover:bg-violet-500/[0.04]">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04]">
              <FileUp className="h-5 w-5 text-violet-300" />
            </div>
            <p className="mt-2.5 text-sm font-semibold text-zinc-100">
              {selectedFile ? selectedFile.name : 'Tải lên file PDF Thể lệ / Booklet'}
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              {selectedFile
                ? `Dung lượng: ${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB (Giới hạn ≤ 3.5 MB)`
                : 'Hỗ trợ PDF đa phương thức (≤ 3.5 MB) — gửi trực tiếp tới Gemini 3.5 Flash-Lite'}
            </p>
            <div className="mt-3.5 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="jf-btn-ghost rounded-lg px-3.5 py-1.5 text-xs font-medium"
              >
                {selectedFile ? 'Đổi file PDF' : 'Chọn file PDF'}
              </button>
              {selectedFile ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
                >
                  Xóa file
                </button>
              ) : null}
            </div>
          </div>

          {/* Textarea alternative */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="booklet-text" className="text-xs font-medium text-zinc-300">
                Hoặc dán nội dung thể lệ (Text)
              </label>
              <button
                type="button"
                onClick={() => setPastedText(SAMPLE_BOOKLET_SNIPPET)}
                className="text-xs font-medium text-violet-300 transition hover:text-violet-200 hover:underline"
              >
                Điền mẫu HACK@HUSTLY
              </button>
            </div>
            <textarea
              id="booklet-text"
              rows={5}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Dán thể lệ, quy định bắt buộc và bảng tiêu chí chấm điểm tại đây..."
              className="w-full rounded-xl border border-white/[0.08] bg-[#0B0C10] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-400/60 focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={isExtracting}
            onClick={() => void handleExtractWithAI()}
            className="jf-btn-ai flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExtracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Gemini 3.5 Flash-Lite đang trích xuất Rubric...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-violet-300" />
                <span>Trích xuất Rubric bằng AI</span>
              </>
            )}
          </button>

          {localMeta ? (
            <div className="pt-1">
              <TelemetryBadge meta={localMeta} label="Extract Rubric" />
            </div>
          ) : null}

          {error ? (
            <ErrorBanner
              error={error}
              onRetry={() => void handleExtractWithAI()}
              onDismiss={() => setError(null)}
            />
          ) : null}

          {notice ? (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.09] px-3.5 py-2.5 text-xs font-medium text-emerald-300">
              {notice}
            </div>
          ) : null}
        </div>

        {/* Active Competition Overview & Mandatory Rules */}
        <div className="jf-card space-y-5 rounded-2xl p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.07] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-violet-400" />
                <h3 className="text-lg font-semibold tracking-tight text-zinc-50">
                  {rubric.competitionName}
                </h3>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                Đơn vị tổ chức: <strong className="text-zinc-200">{rubric.organizer}</strong> • Nguồn:{' '}
                <span className="font-medium text-zinc-300">{rubricSourceLabel}</span>
              </p>
            </div>
            <div
              className={`rounded-full border px-3 py-1 font-mono text-xs font-semibold tabular-nums ${
                totalWeight === 100
                  ? 'border-emerald-500/25 bg-emerald-500/[0.09] text-emerald-300'
                  : 'border-rose-500/25 bg-rose-500/[0.09] text-rose-300'
              }`}
            >
              Tổng trọng số: {totalWeight}% {totalWeight === 100 ? '✓' : '(cần 100%)'}
            </div>
          </div>

          <p className="text-sm leading-relaxed text-zinc-300">{rubric.summary}</p>

          {/* Mandatory Rules Checklist */}
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-zinc-400 uppercase">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Quy định hợp lệ bắt buộc — Compliance Gate ({rubric.mandatoryRules.length} quy tắc)
            </h4>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {rubric.mandatoryRules.map((rule) => (
                <div
                  key={rule.id}
                  className="rounded-xl border border-white/[0.07] bg-[#161821] p-3 text-xs transition hover:border-white/[0.14]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-zinc-100">{rule.title}</span>
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                        rule.severity === 'FAIL'
                          ? 'border-rose-500/25 bg-rose-500/[0.10] text-rose-300'
                          : 'border-amber-500/25 bg-amber-500/[0.10] text-amber-300'
                      }`}
                    >
                      {rule.severity === 'FAIL' ? 'Bắt buộc' : 'Cảnh báo'}
                    </span>
                  </div>
                  <p className="mt-1 leading-relaxed text-zinc-400">{rule.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width Editable 6-Criterion Rubric Table (AG-06 Zero Right-Edge Clipping Preserved) */}
      <section className="jf-card space-y-3 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-[11px] font-medium tracking-[0.14em] text-zinc-400 uppercase">
            Bảng tiêu chí chấm điểm ({rubric.criteria.length} tiêu chí — BTC có thể chỉnh sửa trực tiếp)
          </h4>
          <span className="text-xs text-zinc-500">
            Hiển thị đầy đủ 5 cột (Tiêu chí • Trọng số • Mức 1 • Mức 3 • Mức 5)
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0D0F14]">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-white/[0.03] text-zinc-400">
              <tr>
                <th className="w-[175px] min-w-[155px] border-b border-white/[0.08] px-3.5 py-3 font-semibold">
                  Tiêu chí
                </th>
                <th className="w-[92px] min-w-[84px] border-b border-white/[0.08] px-3 py-3 font-semibold">
                  Trọng số
                </th>
                <th className="border-b border-white/[0.08] px-3.5 py-3 font-semibold">Mức 1 (Thấp)</th>
                <th className="border-b border-white/[0.08] px-3.5 py-3 font-semibold">Mức 3 (Đạt)</th>
                <th className="border-b border-white/[0.08] px-3.5 py-3 font-semibold">
                  Mức 5 (Xuất sắc)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {rubric.criteria.map((c) => (
                <tr key={c.id} className="align-top transition hover:bg-white/[0.02]">
                  <td className="w-[175px] min-w-[155px] px-3.5 py-3">
                    <textarea
                      rows={2}
                      value={c.name}
                      onChange={(e) => handleCriterionUpdate(c.id, 'name', e.target.value)}
                      className="w-full resize-none rounded-lg border border-transparent bg-transparent leading-snug font-semibold text-zinc-100 hover:border-white/[0.12] focus:border-violet-400/60 focus:bg-[#0B0C10] focus:px-2 focus:py-1 focus:outline-none"
                    />
                  </td>
                  <td className="w-[92px] min-w-[84px] px-3 py-3">
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={c.weight}
                        onChange={(e) => handleCriterionUpdate(c.id, 'weight', e.target.value)}
                        className="w-14 rounded-lg border border-white/[0.10] bg-[#0B0C10] px-1.5 py-1 text-center font-mono font-semibold tabular-nums text-violet-300 focus:border-violet-400/60 focus:outline-none"
                      />
                      <span className="font-mono text-zinc-500">%</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-3 leading-relaxed text-zinc-400">{c.level1}</td>
                  <td className="px-3.5 py-3 leading-relaxed text-zinc-300">{c.level3}</td>
                  <td className="px-3.5 py-3 leading-relaxed font-medium text-zinc-100">
                    {c.level5}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
