import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { Part } from '@google/genai';
import type {
  CriterionEvaluation,
  EvaluateSubmissionResponse,
} from '../src/types/judgeflow.js';
import { AppApiError, generateStructuredJson } from './_lib/gemini.js';
import { parseJsonRequestBody, sendApiError } from './_lib/http.js';
import {
  assertPdfSizeWithinLimit,
  evaluateSubmissionRequestSchema,
  geminiEvaluateSubmissionSchema,
  mergeComplianceIssues,
  runDeterministicComplianceChecks,
  submissionEvaluationSchema,
} from './_lib/schemas.js';

const SYSTEM_INSTRUCTION = `Bạn là JudgeFlow AI — Trợ lý chấm thi neo bằng chứng (Evidence-Anchored Judging Copilot, Human-in-the-Loop).
Bạn KHÔNG thay thế giám khảo và KHÔNG tự ý loại đội thi mù quáng. Nhiệm vụ của bạn:
1. Kiểm tra tuân thủ quy chế (Compliance Gate) theo ngữ nghĩa.
   - EVALUATE EACH RULE INDEPENDENTLY. NEVER flag a rule as FAIL or WARNING if the submission satisfies that specific rule (e.g., if a team has 2–3 members, NEVER fail the team-size rule due to violations of other rules).
   - Only output genuine semantic violations NOT already covered by deterministic metadata checks (such as using private user data, submitting pre-existing work, missing AI value / generic chatbot wrapper, or missing one of the 5 memo questions).
   - Do NOT repeat deterministic metadata violations already listed in the input (team size, missing prototype link on line 1, page count > 1 A4, missing screenshot in Q1, video > 180s).
2. Với MỖI tiêu chí trong rubric.criteria, trích xuất bằng chứng nguyên văn (evidenceQuotes), nêu 1–3 điểm mạnh (strengths), 1–3 lỗ hổng/thiếu sót (gaps), đề xuất khoảng điểm tham khảo suggestedRange (min–max trên thang 1–5), và viết judgeGuidance (1–2 câu tiếng Việt ngắn gọn giúp giám khảo kiểm chứng nhanh).

QUY TẮC NGHIÊM NGẶT VỀ TRÍCH DẪN (ANTI-HALLUCINATION):
- Do NOT invent quotes. Every quote MUST appear verbatim or closely anchored in the provided submission; if no evidence exists for a criterion, return an empty evidenceQuotes array and note the absence in gaps.
- Mỗi phần tử trong criteriaEvaluations PHẢI khớp đúng criterionId, criterionName và weight từ rubric đầu vào.
- Ngôn ngữ đầu ra: tiếng Việt rõ ràng, khách quan, ngắn gọn.`;

export async function processEvaluateSubmission(
  body: unknown
): Promise<EvaluateSubmissionResponse> {
  const parsed = evaluateSubmissionRequestSchema.safeParse(body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => i.message).join('; ');
    throw new AppApiError(400, 'VALIDATION_ERROR', details, false);
  }

  const { rubric, submission } = parsed.data;

  // 1. Run deterministic compliance pre-checks on exact metadata
  const deterministicIssues = runDeterministicComplianceChecks(submission);

  // 2. Prepare multimodal / text parts for Gemini 2.5 Flash
  const parts: Part[] = [];

  if (submission.pdfBase64 && submission.pdfBase64.trim().length > 0) {
    const cleanBase64 = assertPdfSizeWithinLimit(submission.pdfBase64);
    parts.push({
      inlineData: {
        mimeType: 'application/pdf',
        data: cleanBase64,
      },
    });
  }

  const promptPayload = `--- RUBRIC CUỘC THI (${rubric.competitionName}) ---
Quy định bắt buộc (mandatoryRules):
${JSON.stringify(rubric.mandatoryRules, null, 2)}

Các tiêu chí chấm điểm (criteria - PHẢI đánh giá đủ từng tiêu chí theo đúng criterionId):
${JSON.stringify(rubric.criteria, null, 2)}

--- THÔNG TIN BÀI NỘP ---
Team: ${submission.teamName}
Dự án: ${submission.projectName}
Hướng giải pháp: ${submission.direction}
Số thành viên: ${submission.memberCount}
Link Prototype: ${submission.prototypeUrl || '(TRỐNG)'}
Repo URL: ${submission.repoUrl || '(không cung cấp)'}
Thời lượng video demo: ${submission.videoDurationSec} giây
Số trang Founder Memo: ${submission.pageCount} trang A4
Có ảnh chụp sản phẩm thật ở Câu 1: ${submission.hasScreenshotInQ1 ? 'Có' : 'Không'}

Các lỗi quy chế đã phát hiện tự động từ metadata (để tham khảo, không cần lặp lại nguyên xi nếu đã rõ):
${JSON.stringify(deterministicIssues, null, 2)}

--- NỘI DUNG BÀI NỘP ---
${submission.contentText ? submission.contentText : '(Xem file PDF đính kèm)'}`;

  parts.push({ text: promptPayload });

  const { data, meta } = await generateStructuredJson({
    systemInstruction: SYSTEM_INSTRUCTION,
    parts,
    responseSchema: geminiEvaluateSubmissionSchema,
    zodSchema: submissionEvaluationSchema,
    temperature: 0.15,
  });

  // 3. Merge deterministic pre-checks with AI semantic compliance issues (with topic dedup & team-size guard)
  const mergedCompliance = mergeComplianceIssues(deterministicIssues, data.issues, submission);

  // 4. Normalize criteriaEvaluations order & bounds to match rubric.criteria exactly
  const evalById = new Map<string, CriterionEvaluation>(
    data.criteriaEvaluations.map((item) => [item.criterionId, item])
  );

  const normalizedCriteriaEvaluations: CriterionEvaluation[] = rubric.criteria.map((criterion) => {
    const found = evalById.get(criterion.id);
    if (!found) {
      return {
        criterionId: criterion.id,
        criterionName: criterion.name,
        weight: criterion.weight,
        evidenceQuotes: [],
        strengths: ['Cần giám khảo xem trực tiếp bài nộp cho tiêu chí này.'],
        gaps: ['Chưa tìm thấy bằng chứng rõ ràng trong bài nộp cho tiêu chí này.'],
        suggestedRange: { min: 1, max: 2 },
        judgeGuidance: 'Giám khảo vui lòng kiểm tra trực tiếp bài nộp vì AI chưa trích xuất được bằng chứng cụ thể.',
      };
    }

    const minScore = Math.max(1, Math.min(5, Math.round(found.suggestedRange.min)));
    const maxScore = Math.max(minScore, Math.min(5, Math.round(found.suggestedRange.max)));

    return {
      ...found,
      criterionId: criterion.id,
      criterionName: criterion.name,
      weight: criterion.weight,
      suggestedRange: { min: minScore, max: maxScore },
    };
  });

  return {
    evaluation: {
      overallStatus: mergedCompliance.overallStatus,
      issues: mergedCompliance.issues,
      criteriaEvaluations: normalizedCriteriaEvaluations,
    },
    meta,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  try {
    if (req.method !== 'POST') {
      res.status(405).json({
        error: {
          code: 'METHOD_NOT_ALLOWED',
          message: 'Endpoint /api/evaluate-submission chỉ hỗ trợ phương thức POST.',
          retryable: false,
        },
      });
      return;
    }

    const body = await parseJsonRequestBody(req);
    const result = await processEvaluateSubmission(body);
    res.status(200).json(result);
  } catch (err) {
    sendApiError(res, '/api/evaluate-submission', err);
  }
}
