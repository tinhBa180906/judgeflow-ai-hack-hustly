import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { Part } from '@google/genai';
import type { ExtractRubricResponse } from '../src/types/judgeflow.js';
import { AppApiError, generateStructuredJson } from './_lib/gemini.js';
import { parseJsonRequestBody, sendApiError } from './_lib/http.js';
import {
  assertPdfSizeWithinLimit,
  competitionRubricSchema,
  extractRubricRequestSchema,
  geminiExtractRubricSchema,
  normalizeRubricWeights,
} from './_lib/schemas.js';

const SYSTEM_INSTRUCTION = `Bạn là chuyên gia thiết kế bộ tiêu chí chấm thi (Rubric Architect) cho hệ thống JudgeFlow AI.
Nhiệm vụ của bạn là đọc thể lệ cuộc thi (PDF hoặc văn bản) và trích xuất chính xác:
1. competitionName, organizer, summary (ngắn gọn, rõ ràng).
2. mandatoryRules: danh sách các quy định bắt buộc/điều kiện hợp lệ để kiểm tra Compliance Gate (gán severity = "FAIL" cho quy định bắt buộc loại trực tiếp, "WARNING" cho quy định cần giám khảo lưu ý).
3. criteria: danh sách tiêu chí chấm điểm với id (slug kebab-case không dấu), name, weight (số dương, tổng tất cả criteria.weight PHẢI bằng 100), description, và mô tả rõ 3 mốc điểm level1, level3, level5.

QUY TẮC BẮT BUỘC:
- Trả về bằng tiếng Việt (giữ nguyên các thuật ngữ sản phẩm/công nghệ phổ biến như Prototype, AI, MVP, Founder Memo, PDF, hustlyspace).
- Không bịa đặt thông tin không có trong tài liệu; nếu thiếu mốc điểm cụ thể cho level1/level3/level5, hãy suy luận hợp lý và ngắn gọn bám sát mô tả tiêu chí trong đề bài.
- Tổng weight của criteria phải đúng bằng 100.`;

export async function processExtractRubric(body: unknown): Promise<ExtractRubricResponse> {
  const parsed = extractRubricRequestSchema.safeParse(body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => i.message).join('; ');
    throw new AppApiError(400, 'VALIDATION_ERROR', details, false);
  }

  const { pdfBase64, text, fileName } = parsed.data;
  const parts: Part[] = [];

  if (pdfBase64 && pdfBase64.trim().length > 0) {
    const cleanBase64 = assertPdfSizeWithinLimit(pdfBase64);
    parts.push({
      inlineData: {
        mimeType: 'application/pdf',
        data: cleanBase64,
      },
    });
  }

  const instructionLines = [
    'Hãy trích xuất cấu trúc CompetitionRubric đầy đủ từ tài liệu thể lệ cuộc thi dưới đây.',
  ];
  if (fileName) {
    instructionLines.push(`Tên file đính kèm: ${fileName}`);
  }
  if (text && text.trim().length > 0) {
    instructionLines.push(`\n--- NỘI DUNG THỂ LỆ ---\n${text.trim()}`);
  }

  parts.push({ text: instructionLines.join('\n') });

  const { data, meta } = await generateStructuredJson({
    systemInstruction: SYSTEM_INSTRUCTION,
    parts,
    responseSchema: geminiExtractRubricSchema,
    zodSchema: competitionRubricSchema,
    temperature: 0.1,
  });

  const normalizedCriteria = normalizeRubricWeights(data.criteria);

  return {
    rubric: {
      ...data,
      criteria: normalizedCriteria,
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
          message: 'Endpoint /api/extract-rubric chỉ hỗ trợ phương thức POST.',
          retryable: false,
        },
      });
      return;
    }

    const body = await parseJsonRequestBody(req);
    const result = await processExtractRubric(body);
    res.status(200).json(result);
  } catch (err) {
    sendApiError(res, '/api/extract-rubric', err);
  }
}
