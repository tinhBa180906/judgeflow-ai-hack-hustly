# Technical Architecture — JudgeFlow AI

- **Date:** 2026-12-17
- **Status:** `CONFIRMED`

## 1. Technology Stack
- **Frontend:** React 19, TypeScript (`strict: true`), Vite, Tailwind CSS (`CONFIRMED`)
- **UI & Visualization:** `lucide-react` (icons), `recharts` (6-axis radar chart), `html-to-image` (PNG export) (`CONFIRMED`)
- **Backend / Serverless:** Vercel Node Serverless Functions (`/api/*.ts`) (`CONFIRMED`)
- **Local Dev Proxy:** Express + `tsx` local API server (`server/dev-api.ts`) proxied via Vite `/api` -> `http://localhost:3001` (`CONFIRMED`)
- **AI & Validation:** `@google/genai` (model `gemini-2.5-flash`, server-side only), `zod` (runtime schema validation) (`CONFIRMED`)
- **Package Manager:** `npm` (`CONFIRMED`)

## 2. Directory Structure
```text
judgeflow-ai/
├── api/                    # Vercel Serverless Functions (e.g., health.ts)
├── server/                 # Local Express dev server wrapping /api handlers
├── src/
│   ├── components/         # Shared UI components
│   ├── data/               # Mock / seed data for MVP demo
│   ├── pages/              # 5 MVP module views
│   ├── services/           # Frontend API clients calling /api/*
│   ├── types/judgeflow.ts  # Strict domain TypeScript interfaces
│   └── App.tsx             # 5-tab App Shell + /api/health status indicator
├── project-management/     # Project Knowledge Base (01–09)
├── vercel.json             # Vercel routing & functions config
└── vite.config.ts          # Vite config with /api dev proxy
```

## 3. Security Boundaries (`CONFIRMED`)
- `GEMINI_API_KEY` is read exclusively in server-side code (`process.env.GEMINI_API_KEY`).
- No `VITE_` prefix is ever used for secret keys.
- `.env` and `.env.local` are strictly ignored via `.gitignore`.
