import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { getHealthPayload } from '../api/health.ts';
import { processExtractRubric } from '../api/extract-rubric.ts';
import { processEvaluateSubmission } from '../api/evaluate-submission.ts';
import { processGenerateFeedback } from '../api/generate-feedback.ts';
import { mapUnknownError } from '../api/_lib/gemini.ts';

// Load .env.local FIRST, then .env (dotenv preserves already-loaded vars)
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const app = express();
const port = Number(process.env.API_PORT ?? 3001);

app.use(cors());
app.use(express.json({ limit: '6mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json(getHealthPayload());
});

app.post('/api/extract-rubric', async (req: Request, res: Response) => {
  try {
    const result = await processExtractRubric(req.body);
    res.status(200).json(result);
  } catch (err) {
    const apiErr = mapUnknownError(err);
    res.status(apiErr.statusCode).json(apiErr.toResponse());
  }
});

app.post('/api/evaluate-submission', async (req: Request, res: Response) => {
  try {
    const result = await processEvaluateSubmission(req.body);
    res.status(200).json(result);
  } catch (err) {
    const apiErr = mapUnknownError(err);
    res.status(apiErr.statusCode).json(apiErr.toResponse());
  }
});

app.post('/api/generate-feedback', async (req: Request, res: Response) => {
  try {
    const result = await processGenerateFeedback(req.body);
    res.status(200).json(result);
  } catch (err) {
    const apiErr = mapUnknownError(err);
    res.status(apiErr.statusCode).json(apiErr.toResponse());
  }
});

// Handle Express body-parser payload too large or invalid JSON cleanly
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const status =
    typeof err === 'object' && err !== null && 'status' in err && typeof err.status === 'number'
      ? err.status
      : 500;
  if (status === 413) {
    res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Kích thước dữ liệu gửi lên vượt quá giới hạn 6 MB. Vui lòng nén file PDF hoặc gửi dạng văn bản.',
        retryable: false,
      },
    });
    return;
  }
  if (status === 400) {
    res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Payload JSON gửi lên không hợp lệ.',
        retryable: false,
      },
    });
    return;
  }
  const apiErr = mapUnknownError(err);
  res.status(apiErr.statusCode).json(apiErr.toResponse());
});

app.listen(port, () => {
  console.log(
    `[JudgeFlow API] Local dev server listening on http://localhost:${port} (geminiConfigured=${Boolean(process.env.GEMINI_API_KEY)})`
  );
});
