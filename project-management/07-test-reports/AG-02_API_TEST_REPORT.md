# AG-02 API Test Report — JudgeFlow AI

- **Date:** 2026-12-17
- **Task ID:** `T-04` (`AG-02` — Gemini 2.5 Flash Structured AI Pipeline, Mock Demo Seed & API Verification)
- **Target Server:** `http://localhost:3001` (`server/dev-api.ts`)
- **Environment `GEMINI_API_KEY`:** Not configured locally (`geminiConfigured=false`)

## 1. Type-Check & Build Verification

### `npx tsc --noEmit`
```text
Command exited with code 0.
No output from the command.
```

### `npm run build`
```text
> judgeflow-ai@0.1.0 build
> tsc --noEmit && vite build

vite v6.4.6 building for production...
transforming...
✓ 1630 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.48 kB │ gzip:  0.33 kB
dist/assets/index-BzHpzXGZ.css   14.50 kB │ gzip:  3.75 kB
dist/assets/index-uP8WQKoL.js   236.39 kB │ gzip: 73.62 kB
✓ built in 1.98s
```

## 2. Automated API Test Execution (`npx tsx scripts/test-api.ts`)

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

## 3. Summary Matrix

| Test Case | Endpoint / Unit | Expected | Observed | Status |
| --- | --- | --- | --- | --- |
| Health Check | `GET /api/health` | HTTP 200 | HTTP 200 (`geminiConfigured=false`) | `PASS` |
| Deterministic Math | `calculateDeterministicScore` | `93.0` | `93.0` | `PASS` |
| TC1 Empty Payload | `POST /api/extract-rubric` | HTTP 400 `VALIDATION_ERROR` | HTTP 400 `VALIDATION_ERROR` | `PASS` |
| TC1b Oversized PDF | `POST /api/extract-rubric` | HTTP 413 `PAYLOAD_TOO_LARGE` | HTTP 413 `PAYLOAD_TOO_LARGE` | `PASS` |
| TC2 Extract Rubric | `POST /api/extract-rubric` | HTTP 200 (live) / HTTP 503 (no key) | HTTP 503 `MISSING_API_KEY` | `SKIPPED (MISSING_API_KEY)` |
| TC3 Evaluate Submission | `POST /api/evaluate-submission` | HTTP 200 (live) / HTTP 503 (no key) | HTTP 503 `MISSING_API_KEY` | `SKIPPED (MISSING_API_KEY)` |
| TC4 Generate Feedback | `POST /api/generate-feedback` | HTTP 200 (live) / HTTP 503 (no key) | HTTP 503 `MISSING_API_KEY` | `SKIPPED (MISSING_API_KEY)` |

## 4. Next Action to Run Live Gemini 2.5 Flash Verification
Add `GEMINI_API_KEY=<your_key>` to `.env.local` (already gitignored), start `npm run dev:api`, and re-run `npx tsx scripts/test-api.ts` to capture live latency, token usage, and VND cost per submission.
