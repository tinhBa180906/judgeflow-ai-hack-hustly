# Decision Log — JudgeFlow AI

- **Date:** 2026-12-17

| ID | Date | Decision | Rationale | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | 2026-12-17 | Use `npm` exclusively as package manager | Standardizes Windows 11 local dev and Vercel CI builds without lockfile conflicts. | `CONFIRMED` |
| DEC-002 | 2026-12-17 | Use Vite + React + TypeScript (`strict: true`) + Tailwind CSS | Fast iteration, strict type safety, zero `any`, clean component architecture. | `CONFIRMED` |
| DEC-003 | 2026-12-17 | Keep `/api/*.ts` compatible with Vercel Node Serverless Functions + local Express dev server (`server/dev-api.ts`) | Allows smooth local Windows development via Vite `/api` proxy without requiring `vercel cli`, while deploying seamlessly to Vercel. | `CONFIRMED` |
| DEC-004 | 2026-12-17 | Restrict `@google/genai` (`gemini-2.5-flash`) strictly to server-side `/api/*` | Prevents API key leakage to the browser and centralizes Zod schema validation. | `CONFIRMED` |
| DEC-005 | 2026-12-17 | Defer external DB/ORM (Supabase/Firebase/Prisma) for MVP | Minimizes setup risk before the 19/12/2026 19:00 deadline; uses typed in-memory/local state for demo reliability. | `CONFIRMED` |
| DEC-006 | 2026-12-18 | Switch default AI model to `gemini-3.5-flash-lite` (with `GEMINI_MODEL` env override) | Google API returned `404 NOT_FOUND` for `gemini-2.5-flash` on new keys; live E2E tests verified `gemini-3.5-flash-lite` PASS with measured cost ~185 VNĐ/submission (`eval + feedback`) and ~132.7 VNĐ for PDF rubric extraction. | `CONFIRMED` |
