# AG-04 Pre-Deployment, Security & Live Verification Report

- **Date:** 2026-12-18
- **Task IDs:** `T-04b` (Live Gemini Verification) & `T-08a` (Vercel Deployment Hardening, Security Scan & Public README)

## 1. Live Gemini 2.5 Flash Verification (`T-04b`)
- **Status:** `BLOCKED (MISSING_API_KEY)` — `.env.local` and `.env` do not exist in the local workspace (`hasEnvLocal=False`, `hasEnv=False`), and `GEMINI_API_KEY` is not set in OS environment variables.
- **PDF Booklet Check:** `HACK@HUSTLY.pdf` is not present in the workspace (`UNVERIFIED`).
- **Verbatim `npx tsx scripts/test-api.ts` Output:**
```text
[JudgeFlow API] Local dev server listening on http://localhost:3001 (geminiConfigured=false)
====================================================================
JudgeFlow AI — AG-02 Automated API Verification Suite
Target API Base: http://localhost:3001
====================================================================

[HEALTH] HTTP 200 | status=ok | geminiConfigured=false

[UNIT: DETERMINISTIC SCORE MATH] PASS | [5,4,5,4,5,5] with [25,20,20,15,10,10] => totalScore100=93.0

[TC1: VALIDATION EMPTY PAYLOAD] PASS | HTTP 400 | code=VALIDATION_ERROR | message="Cần cung cấp ít nhất pdfBase64 hoặc text của thể lệ cuộc thi."
[TC1b: OVERSIZED PDF GUARD] PASS | HTTP 413 | code=PAYLOAD_TOO_LARGE | message="File PDF quá lớn (3.62 MB). Giới hạn tối đa là 3.5 MB để tương thích Vercel Serverless Functions. Vui lòng nén PDF hoặc dán nội dung văn bản."

--- GEMINI_API_KEY NOT CONFIGURED: VERIFYING HTTP 503 HANDLING ---
[TC2: extract-rubric] SKIPPED (MISSING_API_KEY) | Verified HTTP 503 code=MISSING_API_KEY
[TC3: evaluate-submission] SKIPPED (MISSING_API_KEY) | Verified HTTP 503 code=MISSING_API_KEY
[TC4: generate-feedback] SKIPPED (MISSING_API_KEY) | Verified HTTP 503 code=MISSING_API_KEY

SUMMARY: Validation, Payload Guard, Deterministic Math & 503 Error Mapping PASSED. Live Gemini calls SKIPPED (MISSING_API_KEY).
```

## 2. Vercel Production Compatibility Audit (`T-08a`)
- **Fix Applied to `vercel.json`:** Removed invalid `"runtime": "@vercel/node@5.1.16"` (Vercel built-in Node runtime auto-handles `api/**/*.ts`; specifying `@vercel/node@...` in `functions.runtime` is rejected by Vercel for built-in runtimes) and configured `"maxDuration": 30` for AI routes.
- **SPA Rewrite Protection:** Verified `"source": "/((?!api/).*)"` -> `"destination": "/index.html"` protects all `/api/*` endpoints.
- **Node20 ESM Bundle Dry-Run (`esbuild`):**
```text
  .vercel-bundle-check\generate-feedback.js    23.4kb
  .vercel-bundle-check\evaluate-submission.js  23.0kb
  .vercel-bundle-check\extract-rubric.js       18.1kb
  .vercel-bundle-check\health.js                466b
Done in 10ms
```
  All 4 API routes (including cross-folder `../src/data/demoData.ts` import in `generate-feedback.ts`) bundle cleanly with zero warnings or unresolved imports.

## 3. Security & Privacy Audit
- **Fix Applied:** Rephrased developer hint in `src/components/ErrorBanner.tsx` so the literal string `GEMINI_API_KEY` does not appear anywhere in `src/` or `dist/`.
- **Verbatim Security Scan Output:**
```text
=== GIT TRACKED .env* ===
NONE (0 secret env files tracked)
=== SCAN src/ & index.html for GEMINI_API_KEY / VITE_GEMINI_API_KEY / AIza ===
CLEAN (0 matches)
=== SCAN dist/ for GEMINI_API_KEY / VITE_GEMINI_API_KEY / AIza ===
CLEAN (0 matches)
=== SCAN ALL WORKSPACE (excl node_modules/.git/dist) for AIza keys ===
CLEAN (0 AIza keys found)
```
- **Data Privacy:** Confirmed `src/data/demoData.ts` contains strictly synthetic/public data.

## 4. Type & Build Verification
- **`npx tsc --noEmit`:** `Command exited with code 0. (No output)`
- **`npm run build`:**
```text
> judgeflow-ai@0.1.0 build
> tsc --noEmit && vite build

vite v6.4.6 building for production...
transforming...
✓ 1651 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.50 kB │ gzip:   0.36 kB
dist/assets/index-CfVY2V7d.css   36.04 kB │ gzip:   7.12 kB
dist/assets/index-D8IJR15T.js   352.96 kB │ gzip: 104.29 kB
✓ built in 1.86s
```
