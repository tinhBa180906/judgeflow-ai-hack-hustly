import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import { getHealthPayload } from '../api/health.ts';

const app = express();
const port = Number(process.env.API_PORT ?? 3001);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json(getHealthPayload());
});

app.listen(port, () => {
  console.log(`[JudgeFlow API] Local dev server listening on http://localhost:${port}`);
});
