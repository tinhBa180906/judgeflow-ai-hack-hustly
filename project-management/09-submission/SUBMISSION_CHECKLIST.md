# Submission Checklist — HACK@HUSTLY 2026

- **Date:** 2026-12-17
- **Internal Deadline:** 19:00, 19/12/2026 (`CONFIRMED`)

## Technical Readiness
- [x] `AG-01` (`T-03`): Clean full-stack scaffold, `/project-management` KB, `npx tsc --noEmit` & `npm run build` pass (`CONFIRMED`)
- [x] `AG-02` (`T-04`): Gemini 2.5 Flash `/api/*` endpoints, Zod validation & synthetic demo seed built and verified (live key calls pending `.env.local` `GEMINI_API_KEY`) (`IN PROGRESS`)
- [x] `AG-03` (`T-06`): All 5 MVP modules UI implemented, type-checked, built & Vite proxy verified (`CONFIRMED`)
- [x] Security audit: `.env` gitignored, zero API keys in frontend bundle (`CONFIRMED`)
- [x] `AG-04` (`T-08a`): Vercel config hardened, Node20 ESM API bundle verified, security scan CLEAN, public `README.md` complete (`CONFIRMED`)
- [x] `AG-04b` (`T-04b`): Live Gemini E2E run (`scripts/test-api.ts`) PASS on `gemini-3.5-flash-lite` (~184.87 VND/submission, 0 hallucinated quotes) (`CONFIRMED`)
- [ ] Production deployment on Vercel live and tested (`UNVERIFIED`)

## Submission Deliverables
- [ ] Public/accessible GitHub repository with clean commit history (`UNVERIFIED`)
- [ ] Live Vercel demo URL verified (`UNVERIFIED`)
- [ ] Pitch deck & 3-minute demo video/script aligned with MVP (`UNVERIFIED`)
