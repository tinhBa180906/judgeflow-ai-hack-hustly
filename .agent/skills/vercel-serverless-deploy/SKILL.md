---
name: vercel-serverless-deploy
description: >-
  Use this skill when editing vercel.json, vite.config.ts, server/dev-api.ts, api/*.ts,
  or running pre-deployment and Vercel Serverless compatibility checks for JudgeFlow AI.
---

# Vercel Serverless & Local Proxy Standards (JudgeFlow AI)

Keep local Windows 11 development and Vercel production 100% aligned with zero routing or bundling regressions.

## 1. Key Files & Scope
- `vercel.json` — Vercel build, function duration, and SPA rewrite rules.
- `vite.config.ts` — Vite dev server (`:5173`) proxying `/api` to `http://localhost:3001`.
- `server/dev-api.ts` — local Express API server wrapping `api/*.ts` processors.
- `api/*.ts` & `api/_lib/*.ts` — Vercel Serverless Functions and private helper modules.

## 2. Vercel Configuration Rules (`vercel.json`)
- Keep shared backend helpers under `api/_lib/` (leading underscore prevents Vercel from mounting them as public endpoints).
- **Never pin built-in `"runtime": "@vercel/node@..."`** inside `vercel.json` `functions` — Vercel auto-detects `api/**/*.ts` and rejects explicit built-in runtime pins. Set `"maxDuration": 30` only.
- Keep SPA fallback rewrite strictly as:
  `{ "source": "/((?!api/).*)", "destination": "/index.html" }`
  so `/api/*` routes are never intercepted by `index.html`.

## 3. Local Dev Parity (`server/dev-api.ts`)
- Load `.env.local` FIRST, then `.env` via `dotenv` so local Windows keys work without overriding OS env vars.
- Keep `express.json({ limit: '6mb' })` to handle base64 PDFs up to `3.5 MB` decoded cleanly.
- Export pure `process*()` functions from each `api/*.ts` file and call them from both the Vercel default handler and `server/dev-api.ts`.
- Keep all frontend calls on relative `/api/*` URLs (never hardcode `http://localhost:3001` in `src/`).

## 4. Pre-Deploy Verification Steps
1. Run `npx tsc --noEmit` and `npm run build` (must exit `0` and emit clean `dist/`).
2. Verify Node20 ESM bundling of all 4 API routes via `esbuild`:
   `npx esbuild api/health.ts api/extract-rubric.ts api/evaluate-submission.ts api/generate-feedback.ts --bundle --platform=node --target=node20 --format=esm --packages=external --outdir=.vercel-bundle-check`
3. **Always delete `.vercel-bundle-check/` immediately afterward** so zero temp artifacts stay in the repo.
4. Probe `GET http://localhost:5173/api/health` locally to verify Vite proxy parity.

## 5. Deployment Guardrail
- Never execute `vercel --prod`, `vercel deploy`, or `git push` without explicit user confirmation.
- Confirm `GEMINI_API_KEY` is added in Vercel Project Environment Variables and `GET https://<domain>/api/health` returns `geminiConfigured: true`.
