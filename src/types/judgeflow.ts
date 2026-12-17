export type MvpTabId =
  | 'btc-setup'
  | 'compliance-gate'
  | 'judging-copilot'
  | 'feedback-card'
  | 'six-month-vision';

export type ComplianceStatus = 'PASS' | 'WARNING' | 'FAIL';

export type RuleSeverity = 'FAIL' | 'WARNING';

export type SolutionDirection = 'Enhance' | 'Expand' | 'Pivot';

export type ScoreValue = 1 | 2 | 3 | 4 | 5;

export interface AiTelemetryMeta {
  model: string;
  latencyMs: number;
  promptTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  estimatedCostVnd: number;
  mode: 'live';
}

export interface ApiErrorDetail {
  code: string;
  message: string;
  retryable: boolean;
}

export interface ApiErrorResponse {
  error: ApiErrorDetail;
}

export interface HealthCheckResponse {
  status: 'ok';
  service: string;
  geminiConfigured: boolean;
  timestamp: string;
}

export interface MandatoryRule {
  id: string;
  title: string;
  description: string;
  severity: RuleSeverity;
}

export interface RubricCriterion {
  id: string;
  name: string;
  weight: number;
  description: string;
  level1: string;
  level3: string;
  level5: string;
}

export interface CompetitionRubric {
  competitionName: string;
  organizer: string;
  summary: string;
  mandatoryRules: MandatoryRule[];
  criteria: RubricCriterion[];
}

export interface Submission {
  id: string;
  teamName: string;
  projectName: string;
  direction: SolutionDirection;
  memberCount: number;
  prototypeUrl: string;
  repoUrl?: string;
  videoDurationSec: number;
  pageCount: number;
  hasScreenshotInQ1: boolean;
  contentText?: string;
  pdfBase64?: string;
  expectedTier?: 'compliance-fail' | 'average' | 'strong';
  tagline?: string;
}

export interface ComplianceIssue {
  ruleId: string;
  ruleTitle: string;
  severity: RuleSeverity;
  reason: string;
  evidenceQuote: string;
}

export interface EvidenceQuote {
  quote: string;
  section: string;
}

export interface CriterionEvaluation {
  criterionId: string;
  criterionName: string;
  weight: number;
  evidenceQuotes: EvidenceQuote[];
  strengths: string[];
  gaps: string[];
  suggestedRange: {
    min: number;
    max: number;
  };
  judgeGuidance: string;
}

export interface SubmissionEvaluation {
  overallStatus: ComplianceStatus;
  issues: ComplianceIssue[];
  criteriaEvaluations: CriterionEvaluation[];
}

export interface CriterionScoreItem {
  criterionId: string;
  criterionName: string;
  weight: number;
  score: number;
  weightedPoints: number;
}

export interface PublicCompetitionItem {
  id: string;
  name: string;
  organizer: string;
  category:
    | 'Tech/AI'
    | 'Business Case'
    | 'Product Design'
    | 'Research'
    | 'Startup'
    | 'Marketing';
  timeline: string;
  targetAudience: string;
  description: string;
  url: string;
}

export interface NextCompetitionRecommendation {
  competitionId: string;
  name: string;
  organizer: string;
  category: string;
  timeline: string;
  fitReason: string;
}

export interface VerifiedFeedbackCard {
  submissionId: string;
  teamName: string;
  projectName: string;
  competitionName: string;
  issuedAt: string;
  totalScore100: number;
  criterionScores: CriterionScoreItem[];
  overallSummary: string;
  topStrengths: [string, string];
  actionableImprovements: [string, string];
  verifiedBadges: string[];
  nextCompetitions: [NextCompetitionRecommendation, NextCompetitionRecommendation];
  judgeNotes?: string;
}

export interface TalentPoolProfile {
  id: string;
  alias: string;
  universityTag: string;
  roleFocus: string;
  verifiedCompetitionsCount: number;
  averageScore100: number;
  topBadges: string[];
  highlightStrength: string;
  availability: string;
}

// --- API Request / Response Contracts ---

export interface ExtractRubricRequest {
  pdfBase64?: string;
  mimeType?: 'application/pdf';
  text?: string;
  fileName?: string;
}

export interface ExtractRubricResponse {
  rubric: CompetitionRubric;
  meta: AiTelemetryMeta;
}

export interface EvaluateSubmissionRequest {
  rubric: CompetitionRubric;
  submission: Submission;
}

export interface EvaluateSubmissionResponse {
  evaluation: SubmissionEvaluation;
  meta: AiTelemetryMeta;
}

export interface GenerateFeedbackRequest {
  rubric: CompetitionRubric;
  submission: Submission;
  evaluation: SubmissionEvaluation;
  judgeScores: Record<string, number>;
  judgeNotes?: string;
}

export interface GenerateFeedbackResponse {
  feedbackCard: VerifiedFeedbackCard;
  meta: AiTelemetryMeta;
}
