import type { VercelRequest, VercelResponse } from '@vercel/node';

export interface HealthResponse {
  status: 'ok';
  service: string;
  geminiConfigured: boolean;
  timestamp: string;
}

export function getHealthPayload(): HealthResponse {
  return {
    status: 'ok',
    service: 'JudgeFlow AI API',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  };
}

export default function handler(req: VercelRequest, res: VercelResponse): void {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  res.status(200).json(getHealthPayload());
}
