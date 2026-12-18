import { useEffect, useState } from 'react';
import {
  Award,
  Check,
  FileUp,
  RotateCcw,
  Scale,
  ShieldAlert,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import type { HealthCheckResponse, MvpTabId } from './types/judgeflow.ts';
import { checkHealth } from './services/api.ts';
import { JudgeFlowProvider, useJudgeFlow } from './context/JudgeFlowContext.tsx';
import { BTCSetupPage } from './pages/BTCSetupPage.tsx';
import { ComplianceGatePage } from './pages/ComplianceGatePage.tsx';
import { JudgingCopilotPage } from './pages/JudgingCopilotPage.tsx';
import { FeedbackCardPage } from './pages/FeedbackCardPage.tsx';
import { SixMonthVisionPage } from './pages/SixMonthVisionPage.tsx';

interface TabConfig {
  id: MvpTabId;
  step: number;
  label: string;
  rolePerspective: string;
}

const MVP_TABS: TabConfig[] = [
  { id: 'btc-setup', step: 1, label: 'BTC Setup', rolePerspective: 'BTC Dashboard' },
  { id: 'compliance-gate', step: 2, label: 'Compliance Gate', rolePerspective: 'BTC Dashboard' },
  { id: 'judging-copilot', step: 3, label: 'Judging Copilot', rolePerspective: 'BTC Dashboard' },
  { id: 'feedback-card', step: 4, label: 'Feedback Card', rolePerspective: 'Cổng Sinh viên' },
  { id: 'six-month-vision', step: 5, label: '6-Month Vision', rolePerspective: 'Tầm nhìn 6 tháng' },
];

function getTabIcon(tabId: MvpTabId) {
  switch (tabId) {
    case 'btc-setup':
      return <FileUp className="h-3.5 w-3.5" />;
    case 'compliance-gate':
      return <ShieldAlert className="h-3.5 w-3.5" />;
    case 'judging-copilot':
      return <Scale className="h-3.5 w-3.5" />;
    case 'feedback-card':
      return <Award className="h-3.5 w-3.5" />;
    case 'six-month-vision':
      return <Sparkles className="h-3.5 w-3.5" />;
  }
}

function JudgeFlowShell() {
  const {
    activeTab,
    setActiveTab,
    rubric,
    evaluationsBySubmissionId,
    savedDecisionsAt,
    feedbackCardsBySubmissionId,
    resetDemoData,
  } = useJudgeFlow();

  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [loadingHealth, setLoadingHealth] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    async function loadHealth() {
      setLoadingHealth(true);
      try {
        const res = await checkHealth();
        if (!cancelled) {
          setHealth(res);
          setHealthError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setHealth(null);
          setHealthError(err instanceof Error ? err.message : 'API Offline');
        }
      } finally {
        if (!cancelled) {
          setLoadingHealth(false);
        }
      }
    }
    void loadHealth();
    return () => {
      cancelled = true;
    };
  }, []);

  const currentTab = MVP_TABS.find((t) => t.id === activeTab) ?? MVP_TABS[0];

  const completedSteps: Record<MvpTabId, boolean> = {
    'btc-setup': rubric.criteria.length > 0,
    'compliance-gate': Object.keys(evaluationsBySubmissionId).length > 0,
    'judging-copilot': Object.keys(savedDecisionsAt).length > 0,
    'feedback-card': Object.keys(feedbackCardsBySubmissionId).length > 0,
    'six-month-vision': false,
  };

  return (
    <div className="jf-ambient-bg flex min-h-screen flex-col text-zinc-100">
      {/* Frosted Obsidian Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090B]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          {/* Minimal Monogram Brand + Role Pill */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('btc-setup')}
              className="group relative flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/35 bg-gradient-to-br from-violet-500/25 via-[#181A22] to-emerald-500/15 text-xs font-bold tracking-tight text-white shadow-[0_0_20px_-6px_rgba(139,92,246,0.65)] transition hover:border-violet-300/60"
              aria-label="JudgeFlow AI Home"
            >
              JF
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-sm font-semibold tracking-tight text-zinc-50 sm:text-base">
                  JudgeFlow AI
                </h1>
                <span className="text-xs text-zinc-600">×</span>
                <span className="text-xs font-medium text-zinc-400">hustlyspace</span>
                <span className="rounded-full border border-violet-400/25 bg-violet-500/[0.10] px-2.5 py-0.5 text-[11px] font-medium text-violet-300">
                  {currentTab.rolePerspective}
                </span>
              </div>
              <p className="text-[11px] text-zinc-500">
                Evidence-Anchored Judging Copilot • HACK@HUSTLY 2026
              </p>
            </div>
          </div>

          {/* Right Controls: Live API Health Pill + Reset Demo */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs">
              {loadingHealth ? (
                <span className="font-mono text-[11px] text-zinc-400">Checking /api/health...</span>
              ) : health ? (
                <>
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                  </span>
                  <span className="font-mono text-[11px] font-medium text-emerald-300">
                    API Online
                  </span>
                  <span className="text-white/15">|</span>
                  <span
                    className={`font-mono text-[11px] font-medium ${
                      health.geminiConfigured ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    Gemini: {health.geminiConfigured ? 'Ready' : 'Key Missing'}
                  </span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-rose-400" />
                  <span
                    className="font-mono text-[11px] font-medium text-rose-300"
                    title={healthError ?? undefined}
                  >
                    API Offline
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={resetDemoData}
              className="jf-btn-ghost inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
              title="Đặt lại toàn bộ dữ liệu demo về trạng thái ban đầu"
            >
              <RotateCcw className="h-3.5 w-3.5 text-zinc-400" />
              <span>Reset Demo</span>
            </button>
          </div>
        </div>

        {/* Sleek Segmented 5-Step Progress Track */}
        <div className="border-t border-white/[0.06] bg-[#0B0B0F]/90">
          <nav
            className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2 sm:px-6"
            aria-label="5 MVP Modules"
          >
            {MVP_TABS.map((tab) => {
              const isActive = tab.id === activeTab;
              const isDone = completedSteps[tab.id];
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-white font-semibold text-zinc-950 shadow-[0_1px_3px_rgba(0,0,0,0.5)]'
                      : 'border border-transparent text-zinc-400 hover:border-white/[0.08] hover:bg-white/[0.04] hover:text-zinc-100'
                  }`}
                >
                  <span
                    className={`flex h-4.5 w-4.5 items-center justify-center rounded-full font-mono text-[10px] font-semibold ${
                      isActive
                        ? 'bg-zinc-950/12 text-zinc-950'
                        : isDone
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-white/[0.06] text-zinc-400'
                    }`}
                  >
                    {isDone && !isActive ? <Check className="h-2.5 w-2.5 stroke-[3]" /> : tab.step}
                  </span>
                  {getTabIcon(tab.id)}
                  <span>{tab.label}</span>
                  {isDone && isActive ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'btc-setup' ? <BTCSetupPage /> : null}
        {activeTab === 'compliance-gate' ? <ComplianceGatePage /> : null}
        {activeTab === 'judging-copilot' ? <JudgingCopilotPage /> : null}
        {activeTab === 'feedback-card' ? <FeedbackCardPage /> : null}
        {activeTab === 'six-month-vision' ? <SixMonthVisionPage /> : null}
      </main>

      {/* Understated Obsidian Footer */}
      <footer className="border-t border-white/[0.06] bg-[#09090B]/90 py-4 text-center text-[11px] text-zinc-500">
        JudgeFlow AI × hustlyspace • HACK@HUSTLY 2026 • Human-in-the-Loop Evidence-Anchored Judging Copilot (Synthetic Demo Data)
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <JudgeFlowProvider>
      <JudgeFlowShell />
    </JudgeFlowProvider>
  );
}
