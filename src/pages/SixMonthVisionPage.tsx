import { useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  Filter,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { SIX_MONTH_TALENT_POOL_MOCK } from '../data/demoData.ts';
import { useJudgeFlow } from '../context/JudgeFlowContext.tsx';

type ScoreFilter = 'all' | '85' | '90';

export function SixMonthVisionPage() {
  const { feedbackCardsBySubmissionId } = useJudgeFlow();
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [scoreFilter, setScoreFilter] = useState<ScoreFilter>('all');
  const [expandedTalentId, setExpandedTalentId] = useState<string | null>(
    SIX_MONTH_TALENT_POOL_MOCK[0]?.id ?? null
  );

  // Merge any freshly verified feedback cards from this demo session into the talent pool preview
  const combinedProfiles = useMemo(() => {
    const liveCards = Object.values(feedbackCardsBySubmissionId).map((card) => ({
      id: `live-${card.submissionId}`,
      alias: `${card.teamName} (Phiên demo hiện tại)`,
      universityTag: `${card.competitionName} • Verified Live`,
      roleFocus: 'AI Product Engineer',
      verifiedCompetitionsCount: 1,
      averageScore100: card.totalScore100,
      topBadges: card.verifiedBadges,
      highlightStrength: card.topStrengths[0],
      availability: 'Vừa được xác thực bởi Giám khảo',
    }));
    return [...liveCards, ...SIX_MONTH_TALENT_POOL_MOCK];
  }, [feedbackCardsBySubmissionId]);

  const roleOptions = useMemo(() => {
    const unique = new Set(combinedProfiles.map((p) => p.roleFocus));
    return ['all', ...Array.from(unique)];
  }, [combinedProfiles]);

  const filteredProfiles = useMemo(() => {
    return combinedProfiles.filter((profile) => {
      if (selectedRole !== 'all' && profile.roleFocus !== selectedRole) return false;
      if (scoreFilter === '85' && profile.averageScore100 < 85) return false;
      if (scoreFilter === '90' && profile.averageScore100 < 90) return false;
      return true;
    });
  }, [combinedProfiles, selectedRole, scoreFilter]);

  return (
    <div className="space-y-6">
      {/* Hero Banner with Subtle Violet-Emerald Obsidian Aura */}
      <div
        className="jf-card overflow-hidden rounded-2xl p-7"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 65% 80% at 15% 0%, rgba(139, 92, 246, 0.14), transparent 60%), radial-gradient(ellipse 50% 70% at 90% 10%, rgba(16, 185, 129, 0.09), transparent 60%)',
        }}
      >
        <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/[0.12] px-3 py-1 text-[11px] font-medium tracking-wide text-violet-200">
          <Sparkles className="h-3.5 w-3.5 text-violet-300" />
          Bước 5 • Tầm nhìn 6 tháng (Verified Talent Pool — B2B Hiring Layer)
        </div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
          Từ Công cụ Chấm thi BTC → Mạng lưới Nhân tài Xác thực bằng Bằng chứng
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-zinc-300">
          Mỗi thẻ <strong className="text-white">Student Verified Feedback Card</strong> tích lũy theo thời gian tạo thành hồ sơ năng lực được xác thực bởi hội đồng giám khảo thật (tương tự mô hình tăng trưởng của Unstop.ai). Nhà tuyển dụng tìm kiếm sinh viên dựa trên năng lực đã chứng minh qua cuộc thi thay vì chỉ đọc CV tự viết.
        </p>

        {/* 3-Phase Growth & Monetization Strip */}
        <div className="mt-6 grid gap-3.5 md:grid-cols-3">
          <div className="rounded-xl border border-white/[0.08] bg-[#14161F]/90 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
              <Layers className="h-4 w-4 text-violet-400" />
              <span>Tháng 1–2 • Enhance BTC</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Triển khai PDF-to-Rubric, Compliance Gate &amp; Judging Copilot giúp BTC giảm 70% thời gian lọc bài và chấm thi ngay trên hustlyspace.
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#14161F]/90 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              <span>Tháng 3–4 • Viral Feedback Loop</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              100% sinh viên nhận Verified Feedback Card (PNG) chia sẻ LinkedIn/Facebook → kéo lưu lượng tự nhiên và giữ chân sinh viên thi cuộc thi tiếp theo.
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#14161F]/90 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
              <Building2 className="h-4 w-4 text-sky-400" />
              <span>Tháng 6 • B2B Verified Talent Pool</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Doanh nghiệp trả phí SaaS tổ chức Hackathon/Case Competition và mở khóa bộ lọc nhân tài sinh viên đã có điểm xác thực cao.
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar with Crisp White Active Pills */}
      <div className="jf-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
            <Filter className="h-3.5 w-3.5 text-violet-400" />
            Lọc vai trò:
          </span>
          {roleOptions.map((role) => {
            const active = selectedRole === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-white font-semibold text-zinc-950'
                    : 'border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-white/[0.16] hover:bg-white/[0.06]'
                }`}
              >
                {role === 'all' ? 'Tất cả vai trò' : role}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-zinc-300">Điểm xác thực:</span>
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: '85', label: '≥ 85 điểm' },
              { id: '90', label: '≥ 90 điểm' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setScoreFilter(opt.id)}
              className={`rounded-full px-3 py-1 font-mono text-xs font-medium transition ${
                scoreFilter === opt.id
                  ? 'bg-white font-semibold text-zinc-950'
                  : 'border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-white/[0.16] hover:bg-white/[0.06]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Anonymized Verified Talent Bento Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredProfiles.length === 0 ? (
          <div className="jf-card col-span-full rounded-2xl p-8 text-center text-sm text-zinc-400">
            Không có hồ sơ nào khớp bộ lọc hiện tại. Vui lòng chọn lại tiêu chí lọc.
          </div>
        ) : (
          filteredProfiles.map((profile) => {
            const isExpanded = expandedTalentId === profile.id;
            return (
              <article
                key={profile.id}
                className="jf-card flex flex-col justify-between rounded-2xl p-5 transition hover:border-white/[0.16]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Verified Evidence Profile</span>
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-zinc-50">{profile.alias}</h3>
                      <p className="text-xs text-zinc-400">{profile.universityTag}</p>
                    </div>
                    <div className="rounded-xl border border-violet-400/30 bg-violet-500/[0.12] px-3 py-1.5 text-center">
                      <p className="text-[10px] font-medium text-violet-300">Điểm TB</p>
                      <p className="font-mono text-base font-bold tabular-nums text-white">
                        {profile.averageScore100.toFixed(1)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                    <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-medium text-zinc-200">
                      <Briefcase className="h-3 w-3 text-violet-400" />
                      {profile.roleFocus}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/[0.08] px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-300">
                      <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                      {profile.verifiedCompetitionsCount} cuộc thi
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {profile.topBadges.map((badge, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#171923] px-2.5 py-0.5 text-[11px] font-medium text-zinc-200"
                      >
                        <Award className="h-3 w-3 text-violet-400" />
                        {badge}
                      </span>
                    ))}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-zinc-300">
                    {profile.highlightStrength}
                  </p>

                  {isExpanded ? (
                    <div className="mt-3 rounded-xl border border-white/[0.08] bg-[#0D0F14] p-3 text-[11px] text-zinc-300">
                      <p className="font-semibold text-zinc-100">
                        Trạng thái sẵn sàng (Anonymized):
                      </p>
                      <p className="mt-0.5 text-emerald-300">{profile.availability}</p>
                      <p className="mt-1.5 italic text-zinc-500">
                        *Dữ liệu minh họa ẩn danh (synthetic mock) — trong phiên bản B2B, nhà tuyển dụng gửi lời mời kết nối và chỉ xem danh tính khi sinh viên đồng ý (opt-in).
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="mt-4 border-t border-white/[0.07] pt-3">
                  <button
                    type="button"
                    onClick={() => setExpandedTalentId(isExpanded ? null : profile.id)}
                    className="jf-btn-ghost w-full rounded-xl py-2 text-xs font-semibold"
                  >
                    {isExpanded ? 'Thu gọn chi tiết bằng chứng' : 'Xem hồ sơ bằng chứng xác thực'}
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
