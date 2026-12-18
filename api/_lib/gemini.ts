import { GoogleGenAI, type Part, type Schema } from '@google/genai';
import type { z } from 'zod';
import type { AiTelemetryMeta, ApiErrorResponse } from '../../src/types/judgeflow.ts';

export const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

/**
 * Transparent published Gemini 2.5 Flash pricing constants (USD per 1M tokens)
 * Input: $0.30 / 1M tokens | Output (including thinking tokens): $2.50 / 1M tokens
 * FX Rate: 25,500 VND / USD
 */
export const GEMINI_2_5_FLASH_INPUT_USD_PER_1M = 0.3;
export const GEMINI_2_5_FLASH_OUTPUT_USD_PER_1M = 2.5;
export const USD_TO_VND_RATE = 25500;

export class AppApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly retryable: boolean;

  constructor(statusCode: number, code: string, message: string, retryable = false) {
    super(message);
    this.name = 'AppApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.retryable = retryable;
  }

  public toResponse(): ApiErrorResponse {
    return {
      error: {
        code: this.code,
        message: this.message,
        retryable: this.retryable,
      },
    };
  }
}

export function mapUnknownError(err: unknown): AppApiError {
  if (err instanceof AppApiError) {
    return err;
  }

  const message = err instanceof Error ? err.message : 'Unexpected server error';
  const lower = message.toLowerCase();

  if (lower.includes('429') || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
    return new AppApiError(
      429,
      'RATE_LIMITED',
      'Gemini API đang vượt giới hạn tần suất (rate limit). Vui lòng thử lại sau ít giây.',
      true
    );
  }

  if (lower.includes('api key') || lower.includes('unauthorized') || lower.includes('401') || lower.includes('403')) {
    return new AppApiError(
      503,
      'INVALID_API_KEY',
      'GEMINI_API_KEY không hợp lệ hoặc không có quyền truy cập model gemini-2.5-flash.',
      false
    );
  }

  return new AppApiError(502, 'AI_UPSTREAM_ERROR', `Lỗi xử lý từ Gemini API: ${message}`, true);
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppApiError(
      503,
      'MISSING_API_KEY',
      'Chưa cấu hình GEMINI_API_KEY trên server. Vui lòng thêm GEMINI_API_KEY vào .env.local (hoặc Vercel Environment Variables).',
      false
    );
  }
  return new GoogleGenAI({ apiKey });
}

export interface StructuredGeminiParams<T> {
  systemInstruction: string;
  parts: Part[];
  responseSchema: Schema;
  zodSchema: z.ZodType<T>;
  temperature?: number;
}

export interface StructuredGeminiResult<T> {
  data: T;
  meta: AiTelemetryMeta;
}

export async function generateStructuredJson<T>(
  params: StructuredGeminiParams<T>
): Promise<StructuredGeminiResult<T>> {
  const ai = getGeminiClient();
  const startedAt = Date.now();

  let rawText: string | undefined;
  let promptTokens = 0;
  let outputTokens = 0;
  let totalTokens = 0;

  const maxAttempts = 3;
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          {
            role: 'user',
            parts: params.parts,
          },
        ],
        config: {
          systemInstruction: params.systemInstruction,
          temperature: params.temperature ?? 0.2,
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
        },
      });

      rawText = response.text;
      const usage = response.usageMetadata;
      promptTokens = usage?.promptTokenCount ?? 0;
      outputTokens = (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0);
      totalTokens = usage?.totalTokenCount ?? promptTokens + outputTokens;
      lastError = null;
      break;
    } catch (err) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message.toLowerCase() : '';
      const isTransient503 =
        errMsg.includes('503') ||
        errMsg.includes('unavailable') ||
        errMsg.includes('high demand') ||
        errMsg.includes('overloaded');
      if (isTransient503 && attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
        continue;
      }
      throw mapUnknownError(err);
    }
  }

  if (lastError) {
    throw mapUnknownError(lastError);
  }

  const latencyMs = Date.now() - startedAt;

  if (!rawText || rawText.trim().length === 0) {
    throw new AppApiError(
      502,
      'EMPTY_AI_RESPONSE',
      'Gemini API trả về nội dung rỗng. Vui lòng thử lại.',
      true
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new AppApiError(
      502,
      'INVALID_AI_JSON',
      'Gemini API trả về JSON không hợp lệ. Vui lòng thử lại.',
      true
    );
  }

  const validated = params.zodSchema.safeParse(parsedJson);
  if (!validated.success) {
    const issueSummary = validated.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
      .join('; ');
    throw new AppApiError(
      502,
      'AI_SCHEMA_MISMATCH',
      `Dữ liệu trả về từ AI không khớp schema kỳ vọng (${issueSummary}).`,
      true
    );
  }

  const estimatedCostUsd = Number(
    (
      (promptTokens / 1_000_000) * GEMINI_2_5_FLASH_INPUT_USD_PER_1M +
      (outputTokens / 1_000_000) * GEMINI_2_5_FLASH_OUTPUT_USD_PER_1M
    ).toFixed(6)
  );
  const estimatedCostVnd = Number((estimatedCostUsd * USD_TO_VND_RATE).toFixed(2));

  return {
    data: validated.data,
    meta: {
      model: GEMINI_MODEL,
      latencyMs,
      promptTokens,
      outputTokens,
      totalTokens,
      estimatedCostUsd,
      estimatedCostVnd,
      mode: 'live',
    },
  };
}
