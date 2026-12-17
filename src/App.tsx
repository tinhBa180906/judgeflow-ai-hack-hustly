import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  FileUp,
  RotateCcw,
  Scale,
  ShieldAlert,
  Sparkles,
  Wifi,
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
      return <FileUp className="h-4 w-4" />;
    case 'compliance-gate':
      return <ShieldAlert className="h-4 w-4" />;
    case 'judging-copilot':
      return <Scale className="h-4 w-4" />;
    case 'feedback-card':
      return <Award className="h-4 w-4" />;
    case 'six-month-vision':
      return <Sparkles className="h-4 w-4" />;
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
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Top Deep-Navy Brand Header */}
      <header className="sticky top-0 z-40 border-b border-[#0F2942]/20 bg-[#0F2942] text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand + Role Perspective */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('btc-setup')}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E85D3F] text-sm font-black tracking-tight text-white shadow-xs"
            >
              JF
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-white">
                  JudgeFlow AI
                </h1>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-orange-200">
                  {currentTab.rolePerspective}
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Evidence-Anchored Judging Copilot • HACK@HUSTLY 2026
              </p>
            </div>
          </div>

          {/* Right Controls: API Health + Reset Demo */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs">
              {loadingHealth ? (
                <span className="text-slate-300">Đang kiểm tra /api/health...</span>
              ) : health ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="font-semibold text-emerald-300">API Online</span>
                  <span className="text-white/30">|</span>
                  <span
                    className={
                      health.geminiConfigured
                        ? 'font-semibold text-emerald-300'
                        : 'font-semibold text-amber-300'
                    }
                  >
                    Gemini Key: {health.geminiConfigured ? 'Configured' : 'Not Set'}
                  </span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-rose-400" />
                  <span className="font-semibold text-rose-300" title={healthError ?? undefined}>
                    API Offline
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/15 hover:text-white"
              title="Đặt lại toàn bộ dữ liệu demo về trạng thái ban đầu"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo</span>
            </button>
          </div>
        </div>

        {/* 5-Step Navigation Tabs */}
        <div className="border-t border-white/10 bg-[#143250]">
          <nav
            className="mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 py-2 sm:px-6"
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
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    isActive
                      ? 'bg-[#E85D3F] text-white shadow-xs'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                      isActive ? 'bg-white/25 text-white' : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {tab.step}
                  </span>
                  {getTabIcon(tab.id)}
                  <span>{tab.label}</span>
                  {isDone ? (
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${isActive ? 'text-white' : 'text-emerald-400'}`}
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'btc-setup' ? <BTCSetupPage /> : null}
        {activeTab === 'compliance-gate' ? <ComplianceGatePage /> : null}
        {activeTab === 'judging-copilot' ? <JudgingCopilotPage /> : null}
        {activeTab === 'feedback-card' ? <FeedbackCardPage /> : null}
        {activeTab === 'six-month-vision' ? <SixMonthVisionPage /> : null}
      </main>

      {/* Subtle Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        JudgeFlow AI • HACK@HUSTLY 2026 • Human-in-the-Loop Evidence-Anchored Judging Copilot (100% Synthetic Demo Data)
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
