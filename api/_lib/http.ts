import type { VercelRequest, VercelResponse } from '@vercel/node';
import { AppApiError, mapUnknownError } from './gemini.js';

/**
 * Safely parses JSON request body across Vercel Node Serverless environments:
 * handles already-parsed objects, JSON strings, Buffers, or raw Readable streams.
 */
export async function parseJsonRequestBody(req: VercelRequest): Promise<unknown> {
  const existingBody: unknown = req.body;

  if (existingBody !== undefined && existingBody !== null) {
    if (typeof existingBody === 'string') {
      if (existingBody.trim().length === 0) return {};
      try {
        return JSON.parse(existingBody);
      } catch {
        throw new AppApiError(400, 'INVALID_JSON', 'Payload JSON gửi lên không hợp lệ.', false);
      }
    }

    if (Buffer.isBuffer(existingBody)) {
      const text = existingBody.toString('utf8').trim();
      if (text.length === 0) return {};
      try {
        return JSON.parse(text);
      } catch {
        throw new AppApiError(400, 'INVALID_JSON', 'Payload JSON (Buffer) gửi lên không hợp lệ.', false);
      }
    }

    return existingBody;
  }

  // Fallback: read raw stream if req.body was not pre-parsed
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (raw.length === 0) return {};

  try {
    return JSON.parse(raw);
  } catch {
    throw new AppApiError(400, 'INVALID_JSON', 'Payload JSON gửi lên không hợp lệ.', false);
  }
}

export function sendApiError(res: VercelResponse, routeName: string, err: unknown): void {
  const apiErr = mapUnknownError(err);
  console.error(`[JudgeFlow API Error] ${routeName} -> ${apiErr.statusCode} ${apiErr.code}: ${apiErr.message}`);
  res.status(apiErr.statusCode).json(apiErr.toResponse());
}
