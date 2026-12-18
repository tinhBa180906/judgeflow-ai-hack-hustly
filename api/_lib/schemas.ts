import { z } from 'zod';
import { Type, type Schema } from '@google/genai';
import type {
  CompetitionRubric,
  ComplianceIssue,
  ComplianceStatus,
  CriterionScoreItem,
  RubricCriterion,
  Submission,
} from '../../src/types/judgeflow.js';
import { AppApiError } from './gemini.js';

export const MAX_PDF_DECODED_BYTES = Math.floor(3.5 * 1024 * 1024); // ~3.5 MB

export function stripBase64Prefix(input: string): string {
  const commaIdx = input.indexOf(',');
  if (input.startsWith('data:') && commaIdx !== -1) {
    return input.slice(commaIdx + 1).replace(/\s+/g, '');
  }
  return input.replace(/\s+/g, '');
}

export function getDecodedBase64ByteLength(base64Input: string): number {
  const clean = stripBase64Prefix(base64Input);
  if (clean.length === 0) return 0;
  let padding = 0;
  if (clean.endsWith('==')) padding = 2;
  else if (clean.endsWith('=')) padding = 1;
  return Math.floor((clean.length * 3) / 4) - padding;
}

export function assertPdfSizeWithinLimit(pdfBase64: string): string {
  const clean = stripBase64Prefix(pdfBase64);
  const byteLength = getDecodedBase64ByteLength(clean);
  if (byteLength === 0) {
    throw new AppApiError(400, 'INVALID_PDF', 'Nội dung PDF base64 không hợp lệ hoặc bị rỗng.', false);
  }
  if (byteLength > MAX_PDF_DECODED_BYTES) {
    const sizeMb = (byteLength / (1024 * 1024)).toFixed(2);
    throw new AppApiError(
      413,
      'PAYLOAD_TOO_LARGE',
      `File PDF quá lớn (${sizeMb} MB). Giới hạn tối đa là 3.5 MB để tương thích Vercel Serverless Functions. Vui lòng nén PDF hoặc dán nội dung văn bản.`,
      false
    );
  }
  return clean;
}

// ============================================================================
// 1. Zod Request Schemas
// ============================================================================

export const mandatoryRuleSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  severity: z.enum(['FAIL', 'WARNING']),
});

export const rubricCriterionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  weight: z.number().positive(),
  description: z.string().min(1),
  level1: z.string().min(1),
  level3: z.string().min(1),
  level5: z.string().min(1),
});

export const competitionRubricSchema = z.object({
  competitionName: z.string().min(1),
  organizer: z.string().min(1),
  summary: z.string().min(1),
  mandatoryRules: z.array(mandatoryRuleSchema).min(1),
  criteria: z.array(rubricCriterionSchema).min(1),
});

export const extractRubricRequestSchema = z
  .object({
    pdfBase64: z.string().optional(),
    mimeType: z.literal('application/pdf').optional(),
    text: z.string().optional(),
    fileName: z.string().optional(),
  })
  .refine(
    (data) =>
      (typeof data.pdfBase64 === 'string' && data.pdfBase64.trim().length > 0) ||
      (typeof data.text === 'string' && data.text.trim().length > 0),
    {
      message: 'Cần cung cấp ít nhất pdfBase64 hoặc text của thể lệ cuộc thi.',
    }
  );

export const submissionSchema = z.object({
  id: z.string().min(1),
  teamName: z.string().min(1),
  projectName: z.string().min(1),
  direction: z.enum(['Enhance', 'Expand', 'Pivot']),
  memberCount: z.number().int().min(1).max(20),
  prototypeUrl: z.string(),
  repoUrl: z.string().optional(),
  videoDurationSec: z.number().min(0),
  pageCount: z.number().int().min(1),
  hasScreenshotInQ1: z.boolean(),
  contentText: z.string().optional(),
  pdfBase64: z.string().optional(),
  expectedTier: z.enum(['compliance-fail', 'average', 'strong']).optional(),
  tagline: z.string().optional(),
});

export const evaluateSubmissionRequestSchema = z
  .object({
    rubric: competitionRubricSchema,
    submission: submissionSchema,
  })
  .refine(
    (data) =>
      (typeof data.submission.contentText === 'string' &&
        data.submission.contentText.trim().length > 0) ||
      (typeof data.submission.pdfBase64 === 'string' &&
        data.submission.pdfBase64.trim().length > 0),
    {
      message: 'Bài nộp phải có contentText hoặc pdfBase64 để đánh giá.',
    }
  );

export const complianceIssueSchema = z.object({
  ruleId: z.string().min(1),
  ruleTitle: z.string().min(1),
  severity: z.enum(['FAIL', 'WARNING']),
  reason: z.string().min(1),
  evidenceQuote: z.string(),
});

export const evidenceQuoteSchema = z.object({
  quote: z.string().min(1),
  section: z.string().min(1),
});

export const criterionEvaluationSchema = z.object({
  criterionId: z.string().min(1),
  criterionName: z.string().min(1),
  weight: z.number().positive(),
  evidenceQuotes: z.array(evidenceQuoteSchema),
  strengths: z.array(z.string().min(1)).min(1).max(3),
  gaps: z.array(z.string().min(1)).min(1).max(3),
  suggestedRange: z.object({
    min: z.number().min(1).max(5),
    max: z.number().min(1).max(5),
  }),
  judgeGuidance: z.string().min(1),
});

export const submissionEvaluationSchema = z.object({
  overallStatus: z.enum(['PASS', 'WARNING', 'FAIL']),
  issues: z.array(complianceIssueSchema),
  criteriaEvaluations: z.array(criterionEvaluationSchema).min(1),
});

export const generateFeedbackRequestSchema = z.object({
  rubric: competitionRubricSchema,
  submission: submissionSchema,
  evaluation: submissionEvaluationSchema,
  judgeScores: z.record(z.string(), z.number().min(1).max(5)),
  judgeNotes: z.string().optional(),
});

// ============================================================================
// 2. Zod AI Output Schemas
// ============================================================================

export const aiFeedbackOutputSchema = z.object({
  overallSummary: z.string().min(1),
  topStrengths: z.tuple([z.string().min(1), z.string().min(1)]),
  actionableImprovements: z.tuple([z.string().min(1), z.string().min(1)]),
  verifiedBadges: z.array(z.string().min(1)).min(2).max(4),
  nextCompetitions: z.tuple([
    z.object({
      competitionId: z.string().min(1),
      fitReason: z.string().min(1),
    }),
    z.object({
      competitionId: z.string().min(1),
      fitReason: z.string().min(1),
    }),
  ]),
});

// ============================================================================
// 3. Gemini JSON Response Schemas (@google/genai)
// ============================================================================

export const geminiExtractRubricSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    competitionName: { type: Type.STRING },
    organizer: { type: Type.STRING },
    summary: { type: Type.STRING },
    mandatoryRules: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          severity: { type: Type.STRING, enum: ['FAIL', 'WARNING'] },
        },
        required: ['id', 'title', 'description', 'severity'],
      },
    },
    criteria: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          weight: { type: Type.NUMBER },
          description: { type: Type.STRING },
          level1: { type: Type.STRING },
          level3: { type: Type.STRING },
          level5: { type: Type.STRING },
        },
        required: ['id', 'name', 'weight', 'description', 'level1', 'level3', 'level5'],
      },
    },
  },
  required: ['competitionName', 'organizer', 'summary', 'mandatoryRules', 'criteria'],
};

export const geminiEvaluateSubmissionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    overallStatus: { type: Type.STRING, enum: ['PASS', 'WARNING', 'FAIL'] },
    issues: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          ruleId: { type: Type.STRING },
          ruleTitle: { type: Type.STRING },
          severity: { type: Type.STRING, enum: ['FAIL', 'WARNING'] },
          reason: { type: Type.STRING },
          evidenceQuote: { type: Type.STRING },
        },
        required: ['ruleId', 'ruleTitle', 'severity', 'reason', 'evidenceQuote'],
      },
    },
    criteriaEvaluations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          criterionId: { type: Type.STRING },
          criterionName: { type: Type.STRING },
          weight: { type: Type.NUMBER },
          evidenceQuotes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                quote: { type: Type.STRING },
                section: { type: Type.STRING },
              },
              required: ['quote', 'section'],
            },
          },
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          gaps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          suggestedRange: {
            type: Type.OBJECT,
            properties: {
              min: { type: Type.NUMBER },
              max: { type: Type.NUMBER },
            },
            required: ['min', 'max'],
          },
          judgeGuidance: { type: Type.STRING },
        },
        required: [
          'criterionId',
          'criterionName',
          'weight',
          'evidenceQuotes',
          'strengths',
          'gaps',
          'suggestedRange',
          'judgeGuidance',
        ],
      },
    },
  },
  required: ['overallStatus', 'issues', 'criteriaEvaluations'],
};

export const geminiGenerateFeedbackSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    overallSummary: { type: Type.STRING },
    topStrengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      minItems: '2',
      maxItems: '2',
    },
    actionableImprovements: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      minItems: '2',
      maxItems: '2',
    },
    verifiedBadges: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      minItems: '2',
      maxItems: '4',
    },
    nextCompetitions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          competitionId: { type: Type.STRING },
          fitReason: { type: Type.STRING },
        },
        required: ['competitionId', 'fitReason'],
      },
      minItems: '2',
      maxItems: '2',
    },
  },
  required: [
    'overallSummary',
    'topStrengths',
    'actionableImprovements',
    'verifiedBadges',
    'nextCompetitions',
  ],
};

// ============================================================================
// 4. Deterministic Helpers (Weights, Compliance Pre-Checks, Score Math)
// ============================================================================

/**
 * Ensures criterion weights are positive numbers that sum strictly to 100.
 */
export function normalizeRubricWeights(criteria: RubricCriterion[]): RubricCriterion[] {
  if (criteria.length === 0) return criteria;

  const rawSum = criteria.reduce((acc, c) => acc + c.weight, 0);
  if (Math.abs(rawSum - 100) < 0.001) {
    return criteria;
  }

  const scaled = criteria.map((c) => ({
    ...c,
    weight: Math.max(1, Math.round((c.weight / rawSum) * 100)),
  }));

  const scaledSum = scaled.reduce((acc, c) => acc + c.weight, 0);
  const diff = 100 - scaledSum;

  if (diff !== 0) {
    let largestIdx = 0;
    for (let i = 1; i < scaled.length; i++) {
      if (scaled[i].weight > scaled[largestIdx].weight) {
        largestIdx = i;
      }
    }
    scaled[largestIdx] = {
      ...scaled[largestIdx],
      weight: Math.max(1, scaled[largestIdx].weight + diff),
    };
  }

  return scaled;
}

/**
 * Deterministic metadata compliance pre-checks before combining with Gemini semantic checks.
 */
export function runDeterministicComplianceChecks(submission: Submission): ComplianceIssue[] {
  const issues: ComplianceIssue[] = [];

  if (submission.memberCount < 2 || submission.memberCount > 3) {
    issues.push({
      ruleId: 'rule-team-size',
      ruleTitle: 'Quy mô đội thi 2–3 thành viên',
      severity: 'FAIL',
      reason: `Đội thi có ${submission.memberCount} thành viên, vi phạm quy định bắt buộc từ 2–3 thành viên.`,
      evidenceQuote: `memberCount = ${submission.memberCount}`,
    });
  }

  if (!submission.prototypeUrl || submission.prototypeUrl.trim().length === 0) {
    issues.push({
      ruleId: 'rule-prototype-line-1',
      ruleTitle: 'Link Prototype ở dòng 1 của Founder Memo',
      severity: 'FAIL',
      reason: 'Thiếu link prototype tương tác ở dòng đầu tiên của Founder Memo.',
      evidenceQuote: 'prototypeUrl = (trống)',
    });
  }

  if (submission.pageCount > 1) {
    issues.push({
      ruleId: 'rule-memo-1-page',
      ruleTitle: 'Founder Memo tối đa 1 trang A4, đủ 5 câu hỏi',
      severity: 'FAIL',
      reason: `Founder Memo dài ${submission.pageCount} trang A4, vượt quá giới hạn tối đa 1 trang A4.`,
      evidenceQuote: `pageCount = ${submission.pageCount} trang A4`,
    });
  }

  if (!submission.hasScreenshotInQ1) {
    issues.push({
      ruleId: 'rule-memo-1-page',
      ruleTitle: 'Founder Memo tối đa 1 trang A4, đủ 5 câu hỏi',
      severity: 'FAIL',
      reason: 'Câu 1 không đính kèm ảnh chụp màn hình sản phẩm thật theo yêu cầu bắt buộc.',
      evidenceQuote: 'hasScreenshotInQ1 = false',
    });
  }

  if (submission.videoDurationSec > 180) {
    issues.push({
      ruleId: 'rule-demo-video-3min',
      ruleTitle: 'Video demo tối đa 3 phút (180 giây)',
      severity: 'FAIL',
      reason: `Thời lượng video demo là ${submission.videoDurationSec} giây, vượt giới hạn tối đa 180 giây (3 phút).`,
      evidenceQuote: `videoDurationSec = ${submission.videoDurationSec}s`,
    });
  }

  return issues;
}

type DeterministicTopic =
  | 'team-size'
  | 'prototype-link'
  | 'page-count'
  | 'screenshot-q1'
  | 'video-duration';

function detectDeterministicTopics(issue: ComplianceIssue): DeterministicTopic[] {
  const haystack = `${issue.ruleId} ${issue.ruleTitle} ${issue.reason}`.toLowerCase();
  const topics: DeterministicTopic[] = [];

  if (
    issue.ruleId === 'rule-team-size' ||
    haystack.includes('số lượng thành viên') ||
    haystack.includes('quy mô đội') ||
    haystack.includes('membercount') ||
    haystack.includes('team size') ||
    /\b2[\s–-]3\s*(thành viên|người|members?)\b/.test(haystack)
  ) {
    topics.push('team-size');
  }

  if (
    issue.ruleId === 'rule-prototype-line-1' ||
    haystack.includes('link prototype') ||
    haystack.includes('dòng 1') ||
    haystack.includes('dòng đầu tiên') ||
    haystack.includes('prototypeurl')
  ) {
    topics.push('prototype-link');
  }

  if (
    haystack.includes('trang a4') ||
    haystack.includes('quá 1 trang') ||
    haystack.includes('pagecount') ||
    haystack.includes('số trang')
  ) {
    topics.push('page-count');
  }

  if (
    haystack.includes('ảnh chụp') ||
    haystack.includes('screenshot') ||
    haystack.includes('hasscreenshotinq1')
  ) {
    topics.push('screenshot-q1');
  }

  if (
    issue.ruleId === 'rule-demo-video-3min' ||
    haystack.includes('video demo') ||
    haystack.includes('thời lượng video') ||
    haystack.includes('180 giây') ||
    haystack.includes('3 phút') ||
    haystack.includes('videoduration')
  ) {
    topics.push('video-duration');
  }

  return topics;
}

/**
 * Merges deterministic pre-check issues with AI-detected semantic issues,
 * eliminating false-positive team-size violations and topic duplicates across
 * both preloaded and AI-extracted rubrics.
 */
export function mergeComplianceIssues(
  deterministicIssues: ComplianceIssue[],
  aiIssues: ComplianceIssue[],
  submission?: Submission
): { overallStatus: ComplianceStatus; issues: ComplianceIssue[] } {
  const merged: ComplianceIssue[] = [...deterministicIssues];
  const seenKeys = new Set(
    deterministicIssues.map((i) => `${i.ruleId}::${i.reason.toLowerCase().slice(0, 40)}`)
  );
  const coveredTopics = new Set<DeterministicTopic>();
  for (const d of deterministicIssues) {
    for (const topic of detectDeterministicTopics(d)) {
      coveredTopics.add(topic);
    }
  }

  const teamSizeValid =
    submission !== undefined && submission.memberCount >= 2 && submission.memberCount <= 3;

  for (const aiIssue of aiIssues) {
    const topics = detectDeterministicTopics(aiIssue);

    // Safety guard: never allow a false-positive team-size violation when 2 <= memberCount <= 3
    if (teamSizeValid && topics.includes('team-size')) {
      continue;
    }

    // Drop AI issues that duplicate any deterministic metadata violation topic
    if (topics.length > 0 && topics.every((t) => coveredTopics.has(t))) {
      continue;
    }

    const key = `${aiIssue.ruleId}::${aiIssue.reason.toLowerCase().slice(0, 40)}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      merged.push(aiIssue);
    }
  }

  let overallStatus: ComplianceStatus = 'PASS';
  if (merged.some((i) => i.severity === 'FAIL')) {
    overallStatus = 'FAIL';
  } else if (merged.some((i) => i.severity === 'WARNING')) {
    overallStatus = 'WARNING';
  }

  return { overallStatus, issues: merged };
}

/**
 * Deterministic weighted score calculation (NEVER computed by LLM).
 * Formula: totalScore100 = Number(sum((judgeScores[c.id] / 5) * c.weight).toFixed(1))
 */
export function calculateDeterministicScore(
  rubric: CompetitionRubric,
  judgeScores: Record<string, number>
): { totalScore100: number; criterionScores: CriterionScoreItem[] } {
  const criterionScores: CriterionScoreItem[] = [];
  let rawSum = 0;

  for (const criterion of rubric.criteria) {
    const score = judgeScores[criterion.id];
    if (typeof score !== 'number' || Number.isNaN(score) || score < 1 || score > 5) {
      throw new AppApiError(
        400,
        'INVALID_JUDGE_SCORES',
        `Điểm giám khảo cho tiêu chí "${criterion.name}" (${criterion.id}) phải nằm trong khoảng 1–5.`,
        false
      );
    }
    const weighted = (score / 5) * criterion.weight;
    rawSum += weighted;
    criterionScores.push({
      criterionId: criterion.id,
      criterionName: criterion.name,
      weight: criterion.weight,
      score,
      weightedPoints: Number(weighted.toFixed(2)),
    });
  }

  return {
    totalScore100: Number(rawSum.toFixed(1)),
    criterionScores,
  };
}
