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
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#E85D3F]">
            <BookOpen className="h-3.5 w-3.5" />
            Bước 1 • Thiết lập Cuộc thi (BTC Setup)
          </div>
          <h2 className="text-2xl font-bold text-[#0F2942]">
            Trích xuất Rubric &amp; Quy chế từ Thể lệ PDF
          </h2>
          <p className="max-w-2xl text-sm text-slate-600">
            Tải lên file PDF đề bài hoặc dán thể lệ để Gemini 3.5 Flash-Lite tự động cấu trúc hóa bảng tiêu chí chấm điểm (tổng 100%) và bộ quy tắc Compliance Gate. Hoặc dùng 1-Click Demo cho HACK@HUSTLY 2026.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('compliance-gate')}
          className="jf-btn-navy inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-xs"
        >
          <span>Sang Compliance Gate</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Input Card: PDF / Text / 1-Click Demo */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#0F2942]">Nguồn thể lệ cuộc thi</h3>
            <button
              type="button"
              onClick={handleLoadOfficialRubric}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-100"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              1-Click Nạp Rubric Chính thức
            </button>
          </div>

          {/* PDF Drop / Picker */}
          <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-5 text-center transition hover:border-[#E85D3F]/60">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <FileUp className="mx-auto h-8 w-8 text-[#0F2942]" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              {selectedFile ? selectedFile.name : 'Tải lên file PDF Thể lệ / Booklet'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {selectedFile
                ? `Dung lượng: ${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB (Giới hạn ≤ 3.5 MB)`
                : 'Hỗ trợ PDF đa phương thức (≤ 3.5 MB) — gửi trực tiếp tới Gemini 3.5 Flash-Lite'}
            </p>
            <div className="mt-3 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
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
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  Xóa file
                </button>
              ) : null}
            </div>
          </div>

          {/* Textarea alternative */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="booklet-text" className="text-xs font-semibold text-slate-700">
                Hoặc dán nội dung thể lệ (Text)
              </label>
              <button
                type="button"
                onClick={() => setPastedText(SAMPLE_BOOKLET_SNIPPET)}
                className="text-xs font-medium text-[#E85D3F] hover:underline"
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
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={isExtracting}
            onClick={() => void handleExtractWithAI()}
            className="jf-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-xs disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExtracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Gemini 3.5 Flash-Lite đang trích xuất Rubric...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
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
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {notice}
            </div>
          ) : null}
        </div>

        {/* Active Competition Overview & Mandatory Rules */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#E85D3F]" />
                <h3 className="text-lg font-bold text-[#0F2942]">{rubric.competitionName}</h3>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Đơn vị tổ chức: <strong className="text-slate-700">{rubric.organizer}</strong> • Nguồn:{' '}
                <span className="font-medium text-slate-700">{rubricSourceLabel}</span>
              </p>
            </div>
            <div
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                totalWeight === 100
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
              }`}
            >
              Tổng trọng số: {totalWeight}% {totalWeight === 100 ? '✓' : '(cần bằng 100%)'}
            </div>
          </div>

          <p className="text-sm text-slate-600">{rubric.summary}</p>

          {/* Mandatory Rules Checklist */}
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
              <ShieldCheck className="h-4 w-4 text-[#0F2942]" />
              Quy định hợp lệ bắt buộc — Compliance Gate ({rubric.mandatoryRules.length} quy tắc)
            </h4>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {rubric.mandatoryRules.map((rule) => (
                <div
                  key={rule.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-[#0F2942]">{rule.title}</span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        rule.severity === 'FAIL'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {rule.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">{rule.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width Editable 6-Criterion Rubric Table (Zero Right-Edge Clipping) */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
            Bảng tiêu chí chấm điểm ({rubric.criteria.length} tiêu chí — BTC có thể chỉnh sửa trực tiếp)
          </h4>
          <span className="text-xs text-slate-500">
            Hiển thị đầy đủ 5 cột (Tiêu chí • Trọng số • Mức 1 • Mức 3 • Mức 5)
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="w-[175px] min-w-[155px] border-b border-slate-200 px-3.5 py-3 font-semibold">
                  Tiêu chí
                </th>
                <th className="w-[92px] min-w-[84px] border-b border-slate-200 px-3 py-3 font-semibold">
                  Trọng số
                </th>
                <th className="border-b border-slate-200 px-3.5 py-3 font-semibold">Mức 1 (Thấp)</th>
                <th className="border-b border-slate-200 px-3.5 py-3 font-semibold">Mức 3 (Đạt)</th>
                <th className="border-b border-slate-200 px-3.5 py-3 font-semibold">
                  Mức 5 (Xuất sắc)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rubric.criteria.map((c) => (
                <tr key={c.id} className="align-top hover:bg-slate-50/50">
                  <td className="w-[175px] min-w-[155px] px-3.5 py-3">
                    <textarea
                      rows={2}
                      value={c.name}
                      onChange={(e) => handleCriterionUpdate(c.id, 'name', e.target.value)}
                      className="w-full resize-none rounded border border-transparent bg-transparent leading-snug font-semibold text-[#0F2942] hover:border-slate-300 focus:border-[#0F2942] focus:bg-white focus:px-1.5 focus:py-0.5 focus:outline-none"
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
                        className="w-14 rounded border border-slate-200 bg-white px-1.5 py-1 text-center font-bold text-[#E85D3F] focus:border-[#0F2942] focus:outline-none"
                      />
                      <span className="text-slate-400">%</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-3 leading-relaxed text-slate-600">{c.level1}</td>
                  <td className="px-3.5 py-3 leading-relaxed text-slate-700">{c.level3}</td>
                  <td className="px-3.5 py-3 leading-relaxed font-medium text-slate-800">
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
