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
      {/* Hero Banner */}
      <div className="rounded-2xl border border-[#0F2942]/15 bg-gradient-to-br from-[#0F2942] via-[#163453] to-[#1E3A5F] p-7 text-white shadow-sm">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/20 px-3 py-1 text-xs font-semibold text-orange-200">
          <Sparkles className="h-3.5 w-3.5" />
          Bước 5 • Tầm nhìn 6 tháng (Verified Talent Pool — B2B Hiring Layer)
        </div>
        <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Từ Công cụ Chấm thi BTC → Mạng lưới Nhân tài Xác thực bằng Bằng chứng
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-200">
          Mỗi thẻ <strong>Student Verified Feedback Card</strong> tích lũy theo thời gian tạo thành hồ sơ năng lực được xác thực bởi hội đồng giám khảo thật (tương tự mô hình tăng trưởng của Unstop.ai). Nhà tuyển dụng tìm kiếm sinh viên dựa trên năng lực đã chứng minh qua cuộc thi thay vì chỉ đọc CV tự viết.
        </p>

        {/* 3-Phase Growth & Monetization Strip */}
        <div className="mt-6 grid gap-3.5 md:grid-cols-3">
          <div className="rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
            <div className="flex items-center gap-2 text-xs font-bold text-orange-200">
              <Layers className="h-4 w-4" />
              <span>Tháng 1–2 • Enhance BTC</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
              Triển khai PDF-to-Rubric, Compliance Gate &amp; Judging Copilot giúp BTC giảm 70% thời gian lọc bài và chấm thi ngay trên hustlyspace.
            </p>
          </div>
          <div className="rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <TrendingUp className="h-4 w-4" />
              <span>Tháng 3–4 • Viral Feedback Loop</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
              100% sinh viên nhận Verified Feedback Card (PNG) chia sẻ LinkedIn/Facebook → kéo lưu lượng tự nhiên và giữ chân sinh viên thi cuộc thi tiếp theo.
            </p>
          </div>
          <div className="rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
              <Building2 className="h-4 w-4" />
              <span>Tháng 6 • B2B Verified Talent Pool</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
              Doanh nghiệp trả phí SaaS tổ chức Hackathon/Case Competition và mở khóa bộ lọc nhân tài sinh viên đã có điểm xác thực cao.
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2942]">
            <Filter className="h-3.5 w-3.5 text-[#E85D3F]" />
            Lọc vai trò:
          </span>
          {roleOptions.map((role) => {
            const active = selectedRole === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#0F2942] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {role === 'all' ? 'Tất cả vai trò' : role}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#0F2942]">Điểm xác thực:</span>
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
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                scoreFilter === opt.id
                  ? 'bg-[#E85D3F] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Anonymized Verified Talent Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredProfiles.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Không có hồ sơ nào khớp bộ lọc hiện tại. Vui lòng chọn lại tiêu chí lọc.
          </div>
        ) : (
          filteredProfiles.map((profile) => {
            const isExpanded = expandedTalentId === profile.id;
            return (
              <article
                key={profile.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#0F2942]/30"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Verified Evidence Profile</span>
                      </div>
                      <h3 className="mt-1 text-base font-bold text-[#0F2942]">{profile.alias}</h3>
                      <p className="text-xs text-slate-500">{profile.universityTag}</p>
                    </div>
                    <div className="rounded-xl bg-[#0F2942] px-3 py-1.5 text-center text-white">
                      <p className="text-[10px] text-slate-300">Điểm TB</p>
                      <p className="text-base font-extrabold">{profile.averageScore100.toFixed(1)}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-[#0F2942]">
                      <Briefcase className="h-3 w-3 text-[#E85D3F]" />
                      {profile.roleFocus}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      {profile.verifiedCompetitionsCount} cuộc thi xác thực
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {profile.topBadges.map((badge, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700"
                      >
                        <Award className="h-3 w-3 text-[#E85D3F]" />
                        {badge}
                      </span>
                    ))}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-700">
                    {profile.highlightStrength}
                  </p>

                  {isExpanded ? (
                    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
                      <p className="font-bold text-[#0F2942]">Trạng thái sẵn sàng (Anonymized):</p>
                      <p className="mt-0.5">{profile.availability}</p>
                      <p className="mt-1.5 italic text-slate-500">
                        *Dữ liệu minh họa ẩn danh (synthetic mock) — trong phiên bản B2B, nhà tuyển dụng gửi lời mời kết nối và chỉ xem danh tính khi sinh viên đồng ý (opt-in).
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setExpandedTalentId(isExpanded ? null : profile.id)}
                    className="w-full rounded-xl border border-[#0F2942]/20 bg-slate-50 py-2 text-xs font-bold text-[#0F2942] transition hover:bg-[#0F2942] hover:text-white"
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
