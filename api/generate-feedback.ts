import type { VercelRequest, VercelResponse } from '@vercel/node';
import { PUBLIC_COMPETITION_CATALOG } from './_lib/catalog.js';
import type {
  GenerateFeedbackResponse,
  NextCompetitionRecommendation,
  PublicCompetitionItem,
} from '../src/types/judgeflow.js';
import { AppApiError, generateStructuredJson } from './_lib/gemini.js';
import { parseJsonRequestBody, sendApiError } from './_lib/http.js';
import {
  aiFeedbackOutputSchema,
  calculateDeterministicScore,
  geminiGenerateFeedbackSchema,
  generateFeedbackRequestSchema,
} from './_lib/schemas.js';

const SYSTEM_INSTRUCTION = `Bạn là cố vấn phản hồi năng lực (Student Verified Feedback Coach) của JudgeFlow AI.
Dựa trên điểm số CHÍNH THỨC do giám khảo chấm (thang 1–5 theo từng tiêu chí), ghi chú của giám khảo, và bằng chứng đã đánh giá, hãy tạo nội dung Thẻ phản hồi năng lực cá nhân hóa cho đội thi sinh viên bằng tiếng Việt mang tính xây dựng, cụ thể và động viên:
1. overallSummary: 2–3 câu tổng kết rõ ràng, có tham chiếu điểm số & nhận xét của giám khảo.
2. topStrengths: ĐÚNG 2 điểm mạnh cụ thể nhất của bài thi.
3. actionableImprovements: ĐÚNG 2 gợi ý cải thiện thực tế, có thể hành động ngay trong lần thi tiếp theo.
4. verifiedBadges: 2–4 nhãn kỹ năng ngắn gọn (ưu tiên kỹ năng gắn với các tiêu chí đạt >= 4 điểm; nếu không có tiêu chí nào >= 4, cấp nhãn phát triển/tiềm năng phù hợp).
5. nextCompetitions: Chọn ĐÚNG 2 cuộc thi phù hợp nhất từ DANH MỤC CUỘC THI CÔNG KHAI (chỉ dùng chính xác competitionId có trong danh mục, không được bịa ID mới) kèm lý do phù hợp cá nhân hóa (fitReason).`;

function resolveRecommendedCompetition(
  competitionId: string,
  fitReason: string,
  fallbackIndex: number
): NextCompetitionRecommendation {
  const catalogById = new Map<string, PublicCompetitionItem>(
    PUBLIC_COMPETITION_CATALOG.map((c) => [c.id, c])
  );
  const matched =
    catalogById.get(competitionId) ??
    PUBLIC_COMPETITION_CATALOG[fallbackIndex % PUBLIC_COMPETITION_CATALOG.length];

  return {
    competitionId: matched.id,
    name: matched.name,
    organizer: matched.organizer,
    category: matched.category,
    timeline: matched.timeline,
    fitReason,
  };
}

export async function processGenerateFeedback(
  body: unknown
): Promise<GenerateFeedbackResponse> {
  const parsed = generateFeedbackRequestSchema.safeParse(body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => i.message).join('; ');
    throw new AppApiError(400, 'VALIDATION_ERROR', details, false);
  }

  const { rubric, submission, evaluation, judgeScores, judgeNotes } = parsed.data;

  // Deterministic math — NEVER delegated to LLM
  const { totalScore100, criterionScores } = calculateDeterministicScore(rubric, judgeScores);

  const promptText = `--- THÔNG TIN ĐỘI THI ---
Cuộc thi: ${rubric.competitionName}
Đội thi: ${submission.teamName}
Dự án: ${submission.projectName}
Hướng giải pháp: ${submission.direction}

--- ĐIỂM SỐ CHÍNH THỨC DO GIÁM KHẢO QUYẾT ĐỊNH (ĐÃ TÍNH TOÁN XÁC ĐỊNH) ---
Tổng điểm quy đổi thang 100: ${totalScore100} / 100
Chi tiết từng tiêu chí:
${JSON.stringify(criterionScores, null, 2)}

Ghi chú trực tiếp từ giám khảo:
${judgeNotes && judgeNotes.trim().length > 0 ? judgeNotes.trim() : '(Giám khảo không bổ sung ghi chú riêng)'}

--- TÓM TẮT ĐÁNH GIÁ BẰNG CHỨNG ---
Trạng thái Compliance Gate: ${evaluation.overallStatus}
Lỗi quy chế (nếu có): ${JSON.stringify(evaluation.issues, null, 2)}
Điểm mạnh & lỗ hổng theo tiêu chí:
${JSON.stringify(
  evaluation.criteriaEvaluations.map((c) => ({
    criterionName: c.criterionName,
    strengths: c.strengths,
    gaps: c.gaps,
  })),
  null,
  2
)}

--- DANH MỤC CUỘC THI CÔNG KHAI (CHỌN ĐÚNG 2 competitionId KHÁC NHAU) ---
${JSON.stringify(
  PUBLIC_COMPETITION_CATALOG.map((c) => ({
    competitionId: c.id,
    name: c.name,
    category: c.category,
    timeline: c.timeline,
    description: c.description,
  })),
  null,
  2
)}`;

  const { data, meta } = await generateStructuredJson({
    systemInstruction: SYSTEM_INSTRUCTION,
    parts: [{ text: promptText }],
    responseSchema: geminiGenerateFeedbackSchema,
    zodSchema: aiFeedbackOutputSchema,
    temperature: 0.3,
  });

  const rec1 = resolveRecommendedCompetition(
    data.nextCompetitions[0].competitionId,
    data.nextCompetitions[0].fitReason,
    0
  );
  const rec2Raw = resolveRecommendedCompetition(
    data.nextCompetitions[1].competitionId,
    data.nextCompetitions[1].fitReason,
    1
  );
  // Guarantee 2 distinct competitions even if model repeated the same ID
  const rec2 =
    rec2Raw.competitionId === rec1.competitionId
      ? resolveRecommendedCompetition(
          PUBLIC_COMPETITION_CATALOG.find((c) => c.id !== rec1.competitionId)?.id ??
            PUBLIC_COMPETITION_CATALOG[1].id,
          data.nextCompetitions[1].fitReason,
          1
        )
      : rec2Raw;

  return {
    feedbackCard: {
      submissionId: submission.id,
      teamName: submission.teamName,
      projectName: submission.projectName,
      competitionName: rubric.competitionName,
      issuedAt: new Date().toISOString(),
      totalScore100,
      criterionScores,
      overallSummary: data.overallSummary,
      topStrengths: data.topStrengths,
      actionableImprovements: data.actionableImprovements,
      verifiedBadges: data.verifiedBadges,
      nextCompetitions: [rec1, rec2],
      judgeNotes: judgeNotes?.trim() || undefined,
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
          message: 'Endpoint /api/generate-feedback chỉ hỗ trợ phương thức POST.',
          retryable: false,
        },
      });
      return;
    }

    const body = await parseJsonRequestBody(req);
    const result = await processGenerateFeedback(body);
    res.status(200).json(result);
  } catch (err) {
    sendApiError(res, '/api/generate-feedback', err);
  }
}
