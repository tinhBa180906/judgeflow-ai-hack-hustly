export type MvpTabId =
  | 'btc-setup'
  | 'compliance-gate'
  | 'judging-copilot'
  | 'feedback-card'
  | 'six-month-vision';

export type ComplianceStatus = 'PASS' | 'WARNING' | 'FAIL';

export type ComplianceSeverity = 'low' | 'medium' | 'high' | 'critical';

export type ScoreValue = 1 | 2 | 3 | 4 | 5;

export interface RubricCriterion {
  id: string;
  name: string;
  description: string;
  weightPercent: number;
  maxScore: 5;
  scoringGuide: Record<ScoreValue, string>;
}

export interface MandatoryRequirement {
  id: string;
  ruleCode: string;
  title: string;
  description: string;
  required: boolean;
}

export interface CompetitionRubric {
  id: string;
  competitionName: string;
  sourceFileName: string;
  extractedAt: string;
  summary: string;
  criteria: RubricCriterion[];
  mandatoryRequirements: MandatoryRequirement[];
}

export interface ComplianceIssue {
  id: string;
  ruleCode: string;
  severity: ComplianceSeverity;
  message: string;
  evidenceSnippet?: string;
}

export interface Submission {
  id: string;
  teamId: string;
  teamName: string;
  projectTitle: string;
  track: string;
  members: string[];
  submittedAt: string;
  repoUrl?: string;
  demoUrl?: string;
  pitchSummary: string;
  fullText: string;
  complianceStatus: ComplianceStatus;
  complianceIssues: ComplianceIssue[];
}

export interface CriterionEvidence {
  criterionId: string;
  criterionName: string;
  verbatimQuote: string;
  sourceSection: string;
  rationale: string;
  confidence: 'low' | 'medium' | 'high';
}

export interface CriterionScoreDecision {
  criterionId: string;
  criterionName: string;
  score: ScoreValue;
  weightPercent: number;
  judgeNote: string;
  anchoredQuotes: string[];
}

export interface JudgeEvaluation {
  id: string;
  submissionId: string;
  rubricId: string;
  judgeName: string;
  status: 'draft' | 'finalized';
  evidences: CriterionEvidence[];
  decisions: CriterionScoreDecision[];
  weightedTotalScore: number;
  overallComment: string;
  updatedAt: string;
}

export interface RadarMetricPoint {
  criterionId: string;
  criterionName: string;
  score: ScoreValue;
  fullMark: 5;
}

export interface RecommendedCompetition {
  name: string;
  organizer: string;
  timeline: string;
  matchReason: string;
}

export interface VerifiedFeedbackCard {
  id: string;
  submissionId: string;
  teamName: string;
  projectTitle: string;
  competitionName: string;
  issuedAt: string;
  verifiedBy: string;
  overallScore: number;
  radarMetrics: RadarMetricPoint[];
  strengths: [string, string];
  improvements: [string, string];
  nextCompetitions: RecommendedCompetition[];
  verificationHash: string;
}

export interface HealthCheckResponse {
  status: 'ok';
  service: string;
  geminiConfigured: boolean;
  timestamp: string;
}
