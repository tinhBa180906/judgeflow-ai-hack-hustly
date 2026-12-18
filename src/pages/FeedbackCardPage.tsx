import { useEffect, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  Globe,
  GraduationCap,
  Heart,
  Lightbulb,
  Loader2,
  Lock,
  Rocket,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  X,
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

const PUBLISH_STORAGE_KEY = 'judgeflow_published_projects_v1';

interface PublishedProjectConfig {
  publishedAt: string;
  hideDetailedScore: boolean;
  openRoles: boolean;
}

function loadPublishedProjects(): Record<string, PublishedProjectConfig> {
  try {
    const raw = window.localStorage.getItem(PUBLISH_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, PublishedProjectConfig>;
  } catch {
    return {};
  }
}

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

  // 1-Click Publish to hustlyspace Projects state (persisted per submission.id)
  const [publishedMap, setPublishedMap] = useState<Record<string, PublishedProjectConfig>>(() =>
    loadPublishedProjects()
  );
  const [draftPrivacyBySub, setDraftPrivacyBySub] = useState<
    Record<string, { hideDetailedScore: boolean; openRoles: boolean }>
  >({});
  const [showProjectModal, setShowProjectModal] = useState<boolean>(false);
  const [followedPreview, setFollowedPreview] = useState<boolean>(false);
  const [appliedPreview, setAppliedPreview] = useState<boolean>(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(PUBLISH_STORAGE_KEY, JSON.stringify(publishedMap));
    } catch {
      // ignore quota errors
    }
  }, [publishedMap]);

  if (!submission) {
    return null;
  }

  const publishedEntry = publishedMap[submission.id];
  const hideDetailedScore =
    publishedEntry?.hideDetailedScore ??
    draftPrivacyBySub[submission.id]?.hideDetailedScore ??
    true;
  const openRoles =
    publishedEntry?.openRoles ?? draftPrivacyBySub[submission.id]?.openRoles ?? false;

  function updatePublishToggle(field: 'hideDetailedScore' | 'openRoles', value: boolean) {
    if (publishedEntry) {
      setPublishedMap((prev) => ({
        ...prev,
        [submission.id]: {
          ...prev[submission.id],
          [field]: value,
        },
      }));
    } else {
      setDraftPrivacyBySub((prev) => ({
        ...prev,
        [submission.id]: {
          hideDetailedScore: prev[submission.id]?.hideDetailedScore ?? true,
          openRoles: prev[submission.id]?.openRoles ?? false,
          [field]: value,
        },
      }));
    }
  }

  function handlePublishProject() {
    setPublishedMap((prev) => ({
      ...prev,
      [submission.id]: {
        publishedAt: new Date().toISOString(),
        hideDetailedScore,
        openRoles,
      },
    }));
  }

  function handleUnpublishProject() {
    setPublishedMap((prev) => {
      const next = { ...prev };
      delete next[submission.id];
      return next;
    });
    setShowProjectModal(false);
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
        backgroundColor: '#0D0F14',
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
      setExportNotice('Đã xuất thành công ảnh PNG Obsidian 2x sắc nét, sẵn sàng chia sẻ lên LinkedIn/Facebook.');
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
      <div className="jf-card flex flex-wrap items-start justify-between gap-4 rounded-2xl p-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/[0.10] px-3 py-1 text-[11px] font-medium tracking-wide text-violet-300">
            <GraduationCap className="h-3.5 w-3.5" />
            Bước 4 • Cổng Sinh viên (Student Verified Feedback Card)
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-50">
            Thẻ Phản hồi Năng lực Xác thực &amp; Gợi ý Cuộc thi Kế tiếp
          </h2>
          <p className="max-w-2xl text-sm text-zinc-400">
            Biến điểm chấm và nhận xét của giám khảo thành tài sản năng lực xác thực có thể tải ảnh PNG chia sẻ lên LinkedIn/CV, giúp 100% đội thi nhận giá trị ngay cả khi chưa đạt giải cao nhất.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('judging-copilot')}
            className="jf-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-medium"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại Judging Copilot
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('six-month-vision')}
            className="jf-btn-white inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
          >
            <span>Xem Tầm nhìn 6 tháng</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Team Selector Strip */}
      <div className="jf-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-zinc-400">Chọn đội thi:</span>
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
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-white font-semibold text-zinc-950'
                    : 'border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-white/[0.16] hover:bg-white/[0.06]'
                }`}
              >
                <span>{item.teamName}</span>
                {hasCard ? (
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${active ? 'text-emerald-600' : 'text-emerald-400'}`}
                  />
                ) : null}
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
              className="jf-btn-ai inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs disabled:opacity-60"
            >
              {isGenerating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-violet-300" />
              )}
              Tạo lại bằng AI
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={() => void handleExportPng()}
              className="jf-btn-white inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs disabled:opacity-60"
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
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.09] px-4 py-2.5 text-xs font-medium text-emerald-300">
          {exportNotice}
        </div>
      ) : null}

      {/* Empty State -> 1-Click Generate right here */}
      {!card ? (
        <div className="jf-card rounded-2xl p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/15">
            <Award className="h-6 w-6 text-violet-300" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-zinc-50">
            Chưa có Verified Feedback Card cho đội {submission.teamName}
          </h3>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-zinc-400">
            Bạn có thể tạo ngay Thẻ phản hồi năng lực bằng Gemini 3.5 Flash-Lite dựa trên điểm số hiện tại của giám khảo, hoặc quay lại Bước 3 để tinh chỉnh điểm 1–5 trước.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('judging-copilot')}
              className="jf-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium"
            >
              <ArrowLeft className="h-4 w-4" />
              Chấm điểm ở Bước 3
            </button>
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => void handleGenerateFromHere()}
              className="jf-btn-ai inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm disabled:opacity-60"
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
          {/* EXPORTABLE OBSIDIAN COLLECTIBLE CARD (outer wrapper owns mx-auto; cardRef has zero outer margin & zero backdrop-blur) */}
          <div className="mx-auto max-w-4xl">
            <div
              ref={cardRef}
              className="box-border w-full overflow-hidden rounded-3xl border border-white/[0.12] bg-[#0D0F14] text-zinc-100 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]"
            >
              {/* Card Top Branded Obsidian Header (pure CSS gradient, no backdrop-blur for 100% PNG fidelity) */}
              <div
                className="border-b border-white/[0.08] px-8 py-6"
                style={{
                  background:
                    'radial-gradient(circle at 12% 0%, rgba(139, 92, 246, 0.24), transparent 52%), radial-gradient(circle at 88% 15%, rgba(16, 185, 129, 0.16), transparent 48%), linear-gradient(135deg, #0B0D13 0%, #121520 100%)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold tracking-wider text-emerald-300 uppercase">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                      Verified Student Feedback Card
                    </div>
                    <h3 className="break-words text-2xl font-bold tracking-tight text-white">
                      {card.teamName} — {card.projectName}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Cuộc thi: <strong className="text-zinc-100">{card.competitionName}</strong> • Ngày phát hành:{' '}
                      <span className="font-mono text-zinc-300">
                        {new Date(card.issuedAt).toLocaleDateString('vi-VN')}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-2xl border border-violet-400/30 bg-[#141724] px-5 py-3 text-center">
                    <p className="text-[10px] font-semibold tracking-[0.14em] text-violet-300 uppercase">
                      Điểm Xác thực
                    </p>
                    <p className="mt-0.5 font-mono text-3xl font-bold tabular-nums text-white">
                      {card.totalScore100.toFixed(1)}
                      <span className="text-sm font-medium text-zinc-400">/100</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Card Body: Luminous Radar SVG + Summary + Badges + Strengths/Improvements */}
              <div className="grid gap-8 p-8 md:grid-cols-12">
                {/* Left: Crisp 6-Axis Dark Luminous SVG Radar Chart */}
                <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#12141C] p-3 md:col-span-5">
                  <p className="mb-1 text-[11px] font-medium tracking-[0.14em] text-zinc-400 uppercase">
                    Hồ sơ Năng lực 6 Tiêu chí
                  </p>
                  <RadarChartSvg items={card.criterionScores} />
                </div>

                {/* Right: Summary, Badges, 2 Strengths & 2 Improvements */}
                <div className="space-y-5 md:col-span-7">
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.14em] text-zinc-400 uppercase">
                      Tổng kết từ Hội đồng Giám khảo
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-200">
                      {card.overallSummary}
                    </p>
                  </div>

                  {/* Verified Skill Badges */}
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.14em] text-zinc-400 uppercase">
                      Verified Skill Badges
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {card.verifiedBadges.map((badge, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/[0.12] px-3 py-1 text-xs font-medium text-violet-200"
                        >
                          <Award className="h-3.5 w-3.5 text-emerald-400" />
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Exactly 2 Top Strengths & 2 Actionable Improvements */}
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                        <TrendingUp className="h-4 w-4 text-emerald-400" />
                        <span>2 Điểm mạnh nổi bật</span>
                      </div>
                      <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-zinc-200">
                        {card.topStrengths.map((str, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="mt-0.5 font-mono font-semibold text-emerald-400">
                              {idx + 1}.
                            </span>
                            <span>{str}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.06] p-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                        <Lightbulb className="h-4 w-4 text-amber-400" />
                        <span>2 Gợi ý cải thiện thực tế</span>
                      </div>
                      <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-zinc-200">
                        {card.actionableImprovements.map((imp, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="mt-0.5 font-mono font-semibold text-amber-400">
                              {idx + 1}.
                            </span>
                            <span>{imp}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Signature Branding Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#0A0C11] px-8 py-3.5 text-xs text-zinc-400">
                <span className="font-semibold text-zinc-100">
                  Verified by JudgeFlow AI × hustlyspace
                </span>
                <span className="text-zinc-500">
                  Human-in-the-Loop Evaluation • Mã bài nộp:{' '}
                  <code className="font-mono text-zinc-300">{card.submissionId}</code>
                </span>
              </div>
            </div>
          </div>

          {/* 1-Click Publish to hustlyspace Projects & Profile (outside cardRef so PNG export is 100% untouched) */}
          <section className="jf-card mx-auto max-w-4xl rounded-2xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/[0.09] px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  <Rocket className="h-3.5 w-3.5 text-emerald-400" />
                  hustlyspace Projects Integration
                </div>
                <h3 className="text-lg font-semibold tracking-tight text-zinc-50">
                  Đẩy dự án lên hustlyspace Projects &amp; Profile
                </h3>
                <p className="text-xs text-zinc-400">
                  Biến bài thi đã xác thực thành tài sản trên hồ sơ cá nhân chỉ với 1 click — không cần nhập lại tay.
                </p>
              </div>

              {publishedEntry ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFollowedPreview(false);
                      setAppliedPreview(false);
                      setShowProjectModal(true);
                    }}
                    className="jf-btn-white inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
                  >
                    <span>View on hustly Projects →</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleUnpublishProject}
                    className="jf-btn-ghost rounded-xl px-3 py-2.5 text-xs font-medium text-zinc-400 hover:text-rose-300"
                  >
                    Hủy xuất bản
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handlePublishProject}
                  className="jf-btn-white inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Publish to Projects &amp; Profile</span>
                </button>
              )}
            </div>

            {publishedEntry ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.08] px-4 py-2.5 text-xs text-emerald-300">
                <span className="inline-flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  Đã xuất bản lên hustlyspace Projects · Verified by Organizer
                </span>
                <span className="font-mono text-[11px] text-emerald-300/80">
                  {new Date(publishedEntry.publishedAt).toLocaleTimeString('vi-VN')}
                </span>
              </div>
            ) : null}

            {/* Privacy & Open-Roles Toggles */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#161821] p-3.5 transition hover:border-white/[0.15]">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-zinc-100">
                    Chỉ hiện Huy hiệu &amp; Điểm mạnh
                  </p>
                  <p className="text-[11px] leading-relaxed text-zinc-400">
                    Ẩn điểm số chi tiết và gợi ý cải thiện để bảo vệ quyền riêng tư cho đội thi.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={hideDetailedScore}
                  onChange={(e) => updatePublishToggle('hideDetailedScore', e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/20 bg-[#0B0C10] accent-emerald-400"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#161821] p-3.5 transition hover:border-white/[0.15]">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-zinc-100">
                    Mở tuyển thêm thành viên (Open roles)
                  </p>
                  <p className="text-[11px] leading-relaxed text-zinc-400">
                    Hiển thị nhãn Recruiting · Open và vị trí <span className="font-mono text-zinc-300">Frontend / AI Engineer 0/1</span>.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={openRoles}
                  onChange={(e) => updatePublishToggle('openRoles', e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/20 bg-[#0B0C10] accent-violet-400"
                />
              </label>
            </div>
          </section>

          {/* Recommended Next Competitions Section */}
          <section className="jf-card mx-auto max-w-4xl rounded-2xl p-6">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-violet-400" />
              <h3 className="text-lg font-semibold tracking-tight text-zinc-50">
                Cuộc thi phù hợp tiếp theo trên hustlyspace
              </h3>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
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
                    className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#161821] p-4 transition hover:border-violet-400/35"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full border border-violet-400/25 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-medium text-violet-200">
                          {comp.category}
                        </span>
                        <span className="font-mono text-[11px] text-zinc-400">
                          {comp.timeline}
                        </span>
                      </div>
                      <h4 className="mt-2.5 text-sm font-semibold text-zinc-50">{comp.name}</h4>
                      <p className="text-xs text-zinc-400">{comp.organizer}</p>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                        <strong className="text-zinc-100">Lý do phù hợp:</strong> {comp.fitReason}
                      </p>
                    </div>

                    <div className="mt-4 pt-2">
                      <a
                        href={compUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 transition hover:text-emerald-200"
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

      {/* Interactive hustlyspace Projects Preview Modal */}
      {showProjectModal && card ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hustly-project-preview-title"
          onClick={() => setShowProjectModal(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#0B0C10] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Bar Mockup mirroring hustlyspace.com/projects */}
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#111216] px-5 py-3.5">
              <div className="flex items-center gap-2.5 text-xs">
                <span className="font-semibold tracking-tight text-zinc-100">
                  hustlyspace · Projects
                </span>
                <span className="rounded-full border border-violet-400/25 bg-violet-500/[0.12] px-2.5 py-0.5 text-[10px] font-medium text-violet-200">
                  Verified Competition Entry
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowProjectModal(false)}
                className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/[0.08] hover:text-white"
                aria-label="Đóng xem trước"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Verified Project Card Body */}
            <div className="space-y-5 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/[0.10] px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                      Verified by Organizer
                    </span>
                    <span className="rounded-full border border-white/[0.10] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
                      {rubric.competitionName}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/[0.08] px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Active
                    </span>
                    {openRoles ? (
                      <span className="rounded-full border border-sky-400/30 bg-sky-500/[0.12] px-2 py-0.5 font-mono text-[10px] font-medium text-sky-300">
                        Recruiting · Open
                      </span>
                    ) : (
                      <span className="rounded-full border border-white/[0.10] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-400">
                        Closed
                      </span>
                    )}
                  </div>

                  <h4
                    id="hustly-project-preview-title"
                    className="text-xl font-bold tracking-tight text-white"
                  >
                    {submission.projectName}
                  </h4>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-zinc-500" />
                      <strong className="text-zinc-200">{submission.teamName}</strong> ·{' '}
                      <span className="font-mono">{submission.memberCount} thành viên</span>
                    </span>
                    {openRoles ? (
                      <span className="rounded-md border border-sky-400/25 bg-sky-500/[0.08] px-2 py-0.5 font-mono text-[11px] text-sky-200">
                        Frontend / AI Engineer 0/1
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Privacy-aware Score Badge */}
                {!hideDetailedScore ? (
                  <div className="rounded-xl border border-violet-400/30 bg-violet-500/[0.12] px-4 py-2.5 text-center">
                    <p className="text-[10px] font-medium tracking-wider text-violet-300 uppercase">
                      Verified Score
                    </p>
                    <p className="font-mono text-xl font-bold tabular-nums text-white">
                      {card.totalScore100.toFixed(1)}
                      <span className="text-xs font-normal text-zinc-400">/100</span>
                    </p>
                  </div>
                ) : null}
              </div>

              <p className="text-sm leading-relaxed text-zinc-300">
                {card.overallSummary || submission.tagline}
              </p>

              {/* Verified Badges */}
              <div className="flex flex-wrap gap-2">
                {card.verifiedBadges.map((badge, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 rounded-full border border-violet-400/25 bg-violet-500/[0.10] px-2.5 py-1 text-xs font-medium text-violet-200"
                  >
                    <Award className="h-3.5 w-3.5 text-emerald-400" />
                    {badge}
                  </span>
                ))}
              </div>

              {/* Verified Strengths */}
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4">
                <p className="text-xs font-semibold text-emerald-300">
                  Điểm mạnh đã được Giám khảo xác thực
                </p>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-zinc-200">
                  {card.topStrengths.map((str, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono font-semibold text-emerald-400">{idx + 1}.</span>
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Privacy Lock Note when hideDetailedScore is ON */}
              {hideDetailedScore ? (
                <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs text-zinc-400">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                  <span>Điểm chi tiết &amp; góp ý được giữ riêng tư theo lựa chọn của đội.</span>
                </div>
              ) : null}

              {/* Verified Prototype Link + Compliance Gate Badge */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#111216] px-4 py-3">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/[0.09] px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-300">
                    <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                    Passed Compliance Gate
                  </span>
                  <a
                    href={submission.prototypeUrl || 'https://hustly.space'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-violet-300 hover:text-violet-200 hover:underline"
                  >
                    <span>{submission.prototypeUrl || 'https://hustly.space (Demo Link)'}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {/* Bottom Action Bar matching hustlyspace.com/projects */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                <span className="text-[11px] text-zinc-500">
                  Auto-synced from JudgeFlow AI • Zero manual re-entry
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFollowedPreview((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                      followedPreview
                        ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                        : 'jf-btn-ghost'
                    }`}
                  >
                    <Heart className="h-3.5 w-3.5" />
                    <span>{followedPreview ? 'Following' : 'Follow'}</span>
                  </button>
                  {openRoles ? (
                    <button
                      type="button"
                      onClick={() => setAppliedPreview(true)}
                      className="jf-btn-white inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>{appliedPreview ? 'Applied ✓' : 'Apply'}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
