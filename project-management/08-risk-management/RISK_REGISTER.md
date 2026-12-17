# Risk Register — JudgeFlow AI

- **Date:** 2026-12-17

| ID | Risk | Likelihood | Impact | Mitigation | Status |
| --- | --- | --- | --- | --- | --- |
| R-01 | `GEMINI_API_KEY` accidentally exposed in client bundle | Low | Critical | Never use `VITE_` prefix; keep `@google/genai` only in `/api/*`; enforce `.gitignore` on `.env*`. | `CONFIRMED` |
| R-02 | Gemini API rate limit or latency during live hackathon demo | Medium | High | Use `gemini-2.5-flash`, validate responses with `zod`, and provide deterministic fallback sample data for offline resilience. | `PROPOSED` |
| R-03 | Local vs. Vercel `/api/*` routing mismatch on Windows | Medium | Medium | Mirror Vercel `(req, res)` handler signature in `api/*.ts`, proxy `/api` in `vite.config.ts` to `server/dev-api.ts`, and verify on Vercel early. | `IN PROGRESS` |
| R-04 | `html-to-image` PNG export clipping or font/CORS issues | Medium | Medium | Keep Student Verified Feedback Card self-contained with inline styles/Tailwind classes and system/local fonts; test export in Chrome before submission. | `PROPOSED` |
| R-05 | Tight deadline (19:00, 19/12/2026) | High | High | Strict MVP scope (5 core modules, no unnecessary DB/ORM), incremental verification after each AG step. | `CONFIRMED` |
