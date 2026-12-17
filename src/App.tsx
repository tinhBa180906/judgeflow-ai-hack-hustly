import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  FileUp,
  Scale,
  ShieldAlert,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { HealthCheckResponse, MvpTabId } from './types/judgeflow.ts';
import { fetchApiHealth } from './services/api.ts';

interface TabConfig {
  id: MvpTabId;
  label: string;
  shortDesc: string;
  phaseNote: string;
}

const MVP_TABS: TabConfig[] = [
  {
    id: 'btc-setup',
    label: 'BTC Setup',
    shortDesc: 'Upload competition PDF and extract structured judging rubric & mandatory compliance rules.',
    phaseNote: 'Scheduled for AG-02 / AG-03',
  },
  {
    id: 'compliance-gate',
    label: 'Compliance Gate',
    shortDesc: 'Screen team submissions, detect rule violations, and display clear compliance explanations.',
    phaseNote: 'Scheduled for AG-02 / AG-03',
  },
  {
    id: 'judging-copilot',
    label: 'Judging Copilot',
    shortDesc: 'Evidence-anchored scoring with verbatim quotes across 6 criteria — human judges own final 1–5 scores.',
    phaseNote: 'Scheduled for AG-02 / AG-03',
  },
  {
    id: 'feedback-card',
    label: 'Feedback Card',
    shortDesc: '6-criterion radar chart, 2 strengths, 2 improvements, PNG export, and next-competition recommendations.',
    phaseNote: 'Scheduled for AG-03',
  },
  {
    id: 'six-month-vision',
    label: '6-Month Vision',
    shortDesc: 'Verified Talent Pool showcase connecting verified student feedback cards with recruiters.',
    phaseNote: 'Scheduled for AG-03',
  },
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

export default function App() {
  const [activeTab, setActiveTab] = useState<MvpTabId>('btc-setup');
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [loadingHealth, setLoadingHealth] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;

    async function checkHealth() {
      setLoadingHealth(true);
      try {
        const payload = await fetchApiHealth();
        if (!cancelled) {
          setHealth(payload);
          setHealthError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setHealth(null);
          setHealthError(err instanceof Error ? err.message : 'Unable to reach /api/health');
        }
      } finally {
        if (!cancelled) {
          setLoadingHealth(false);
        }
      }
    }

    void checkHealth();
    return () => {
      cancelled = true;
    };
  }, []);

  const currentTab = MVP_TABS.find((tab) => tab.id === activeTab) ?? MVP_TABS[0];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 font-bold text-white">
              JF
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-white">JudgeFlow AI</h1>
              <p className="text-xs text-slate-400">
                Evidence-Anchored Judging Copilot • HACK@HUSTLY 2026
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs">
            {loadingHealth ? (
              <span className="text-slate-400">Checking /api/health...</span>
            ) : health ? (
              <>
                <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                <span className="font-medium text-emerald-300">API Online</span>
                <span className="text-slate-500">|</span>
                <span className={health.geminiConfigured ? 'text-emerald-300' : 'text-amber-300'}>
                  Gemini Key: {health.geminiConfigured ? 'Configured' : 'Not Set'}
                </span>
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 text-rose-400" />
                <span className="font-medium text-rose-300">API Offline</span>
                {healthError ? <span className="hidden text-slate-400 sm:inline">({healthError})</span> : null}
              </>
            )}
          </div>
        </div>

        <nav className="mx-auto max-w-6xl px-6" aria-label="MVP Modules">
          <div className="flex gap-1 overflow-x-auto pb-2">
            {MVP_TABS.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {getTabIcon(tab.id)}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
                {getTabIcon(currentTab.id)}
                <span>MVP Module Scaffold</span>
              </div>
              <h2 className="text-2xl font-semibold text-white">{currentTab.label}</h2>
              <p className="max-w-2xl text-sm text-slate-300">{currentTab.shortDesc}</p>
            </div>

            <span className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-medium text-slate-300">
              {currentTab.phaseNote}
            </span>
          </div>

          <div className="mt-8 grid gap-4 border-t border-slate-800 pt-6 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>Human-in-the-Loop</span>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                AI surfaces verbatim evidence and compliance signals; human judges retain 100% authority over final scores.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-indigo-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>Server-Side Gemini Pipeline</span>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                All Gemini 2.5 Flash calls run exclusively inside Vercel Serverless Functions under <code className="text-slate-200">/api/*</code>.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-sky-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>Strict Type Safety</span>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Shared domain contracts in <code className="text-slate-200">src/types/judgeflow.ts</code> ready for AG-02 &amp; AG-03.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
