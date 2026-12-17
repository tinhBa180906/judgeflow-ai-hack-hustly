import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEMO_SUBMISSIONS, OFFICIAL_HACK_HUSTLY_RUBRIC } from '../data/demoData.ts';
import type {
  AiTelemetryMeta,
  CompetitionRubric,
  MvpTabId,
  Submission,
  SubmissionEvaluation,
  VerifiedFeedbackCard,
} from '../types/judgeflow.ts';

const STORAGE_KEY = 'judgeflow_ai_state_v1';

interface PersistedState {
  rubric: CompetitionRubric;
  rubricSourceLabel: string;
  submissions: Submission[];
  selectedSubmissionId: string;
  evaluationsBySubmissionId: Record<string, SubmissionEvaluation>;
  judgeScoresBySubmissionId: Record<string, Record<string, number>>;
  judgeNotesBySubmissionId: Record<string, string>;
  savedDecisionsAt: Record<string, string>;
  feedbackCardsBySubmissionId: Record<string, VerifiedFeedbackCard>;
}

/**
 * Deterministic weighted score matching backend calculateDeterministicScore exactly:
 * Math.round(sum((score / 5) * weight) * 10) / 10
 */
export function computeWeightedScore100(
  rubric: CompetitionRubric,
  scores: Record<string, number>
): number {
  let sum = 0;
  for (const c of rubric.criteria) {
    const raw = scores[c.id];
    const score = typeof raw === 'number' && raw >= 1 && raw <= 5 ? raw : 3;
    sum += (score / 5) * c.weight;
  }
  return Math.round(sum * 10) / 10;
}

export function buildDefaultScoresForRubric(
  rubric: CompetitionRubric,
  evaluation?: SubmissionEvaluation
): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const c of rubric.criteria) {
    const matched = evaluation?.criteriaEvaluations.find((e) => e.criterionId === c.id);
    if (matched) {
      const mid = Math.round((matched.suggestedRange.min + matched.suggestedRange.max) / 2);
      scores[c.id] = Math.max(1, Math.min(5, mid));
    } else {
      scores[c.id] = 3;
    }
  }
  return scores;
}

function getDefaultPersistedState(): PersistedState {
  return {
    rubric: OFFICIAL_HACK_HUSTLY_RUBRIC,
    rubricSourceLabel: 'HACK@HUSTLY 2026 Official Rubric (Preloaded)',
    submissions: DEMO_SUBMISSIONS,
    selectedSubmissionId: DEMO_SUBMISSIONS[2]?.id ?? DEMO_SUBMISSIONS[0].id,
    evaluationsBySubmissionId: {},
    judgeScoresBySubmissionId: {},
    judgeNotesBySubmissionId: {},
    savedDecisionsAt: {},
    feedbackCardsBySubmissionId: {},
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultPersistedState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const defaults = getDefaultPersistedState();
    return {
      rubric: parsed.rubric?.criteria?.length ? parsed.rubric : defaults.rubric,
      rubricSourceLabel: parsed.rubricSourceLabel ?? defaults.rubricSourceLabel,
      submissions: parsed.submissions?.length ? parsed.submissions : defaults.submissions,
      selectedSubmissionId: parsed.selectedSubmissionId ?? defaults.selectedSubmissionId,
      evaluationsBySubmissionId: parsed.evaluationsBySubmissionId ?? {},
      judgeScoresBySubmissionId: parsed.judgeScoresBySubmissionId ?? {},
      judgeNotesBySubmissionId: parsed.judgeNotesBySubmissionId ?? {},
      savedDecisionsAt: parsed.savedDecisionsAt ?? {},
      feedbackCardsBySubmissionId: parsed.feedbackCardsBySubmissionId ?? {},
    };
  } catch {
    return getDefaultPersistedState();
  }
}

interface JudgeFlowContextValue extends PersistedState {
  activeTab: MvpTabId;
  setActiveTab: (tab: MvpTabId) => void;
  latestTelemetry: AiTelemetryMeta | null;
  setLatestTelemetry: (meta: AiTelemetryMeta | null) => void;
  setRubricWithSource: (rubric: CompetitionRubric, sourceLabel: string) => void;
  addSubmission: (submission: Submission) => void;
  setSelectedSubmissionId: (submissionId: string) => void;
  setEvaluationForSubmission: (submissionId: string, evaluation: SubmissionEvaluation) => void;
  setJudgeScore: (submissionId: string, criterionId: string, score: number) => void;
  setJudgeNotes: (submissionId: string, notes: string) => void;
  saveJudgeDecision: (submissionId: string) => void;
  setFeedbackCardForSubmission: (submissionId: string, card: VerifiedFeedbackCard) => void;
  resetDemoData: () => void;
}

const JudgeFlowContext = createContext<JudgeFlowContextValue | null>(null);

export function JudgeFlowProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<MvpTabId>('btc-setup');
  const [latestTelemetry, setLatestTelemetry] = useState<AiTelemetryMeta | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues safely
    }
  }, [state]);

  const setRubricWithSource = useCallback((rubric: CompetitionRubric, sourceLabel: string) => {
    setState((prev) => ({
      ...prev,
      rubric,
      rubricSourceLabel: sourceLabel,
    }));
  }, []);

  const addSubmission = useCallback((submission: Submission) => {
    setState((prev) => ({
      ...prev,
      submissions: [submission, ...prev.submissions],
      selectedSubmissionId: submission.id,
    }));
  }, []);

  const setSelectedSubmissionId = useCallback((submissionId: string) => {
    setState((prev) => ({
      ...prev,
      selectedSubmissionId: submissionId,
    }));
  }, []);

  const setEvaluationForSubmission = useCallback(
    (submissionId: string, evaluation: SubmissionEvaluation) => {
      setState((prev) => {
        const existingScores = prev.judgeScoresBySubmissionId[submissionId];
        const nextScores =
          existingScores && Object.keys(existingScores).length === prev.rubric.criteria.length
            ? existingScores
            : buildDefaultScoresForRubric(prev.rubric, evaluation);

        return {
          ...prev,
          evaluationsBySubmissionId: {
            ...prev.evaluationsBySubmissionId,
            [submissionId]: evaluation,
          },
          judgeScoresBySubmissionId: {
            ...prev.judgeScoresBySubmissionId,
            [submissionId]: nextScores,
          },
        };
      });
    },
    []
  );

  const setJudgeScore = useCallback((submissionId: string, criterionId: string, score: number) => {
    const clamped = Math.max(1, Math.min(5, Math.round(score)));
    setState((prev) => {
      const current =
        prev.judgeScoresBySubmissionId[submissionId] ??
        buildDefaultScoresForRubric(prev.rubric, prev.evaluationsBySubmissionId[submissionId]);
      return {
        ...prev,
        judgeScoresBySubmissionId: {
          ...prev.judgeScoresBySubmissionId,
          [submissionId]: {
            ...current,
            [criterionId]: clamped,
          },
        },
      };
    });
  }, []);

  const setJudgeNotes = useCallback((submissionId: string, notes: string) => {
    setState((prev) => ({
      ...prev,
      judgeNotesBySubmissionId: {
        ...prev.judgeNotesBySubmissionId,
        [submissionId]: notes,
      },
    }));
  }, []);

  const saveJudgeDecision = useCallback((submissionId: string) => {
    setState((prev) => ({
      ...prev,
      savedDecisionsAt: {
        ...prev.savedDecisionsAt,
        [submissionId]: new Date().toISOString(),
      },
    }));
  }, []);

  const setFeedbackCardForSubmission = useCallback(
    (submissionId: string, card: VerifiedFeedbackCard) => {
      setState((prev) => ({
        ...prev,
        feedbackCardsBySubmissionId: {
          ...prev.feedbackCardsBySubmissionId,
          [submissionId]: card,
        },
      }));
    },
    []
  );

  const resetDemoData = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState(getDefaultPersistedState());
    setLatestTelemetry(null);
    setActiveTab('btc-setup');
  }, []);

  return (
    <JudgeFlowContext.Provider
      value={{
        ...state,
        activeTab,
        setActiveTab,
        latestTelemetry,
        setLatestTelemetry,
        setRubricWithSource,
        addSubmission,
        setSelectedSubmissionId,
        setEvaluationForSubmission,
        setJudgeScore,
        setJudgeNotes,
        saveJudgeDecision,
        setFeedbackCardForSubmission,
        resetDemoData,
      }}
    >
      {children}
    </JudgeFlowContext.Provider>
  );
}

export function useJudgeFlow(): JudgeFlowContextValue {
  const ctx = useContext(JudgeFlowContext);
  if (!ctx) {
    throw new Error('useJudgeFlow must be used inside JudgeFlowProvider');
  }
  return ctx;
}
