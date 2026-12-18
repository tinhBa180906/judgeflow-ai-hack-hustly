---
name: gemini-structured-ai
description: >-
  Use this skill when editing api/_lib/*, api/*.ts, scripts/test-api.ts, AI prompts,
  JSON response schemas, or debugging live Google Gemini 2.5 Flash endpoints in JudgeFlow AI.
---

# Gemini Structured AI Pipeline (JudgeFlow AI)

Follow these verified constraints whenever modifying server-side AI code in `api/`.

## 1. Key Files & Scope
- `api/_lib/gemini.ts` — shared `@google/genai` client, structured JSON caller, telemetry & error mapper.
- `api/_lib/schemas.ts` — Zod schemas, Gemini `Schema` objects, PDF size guard, deterministic math & compliance pre-checks.
- `api/extract-rubric.ts`, `api/evaluate-submission.ts`, `api/generate-feedback.ts` — serverless endpoints.
- `scripts/test-api.ts` — automated API verification suite.

## 2. SDK, Model & Schema Rules
- Use `@google/genai@1.52.0` exclusively server-side with model `gemini-2.5-flash` and `thinkingConfig: { thinkingBudget: 0 }` for fast structured JSON responses.
- Enforce BOTH Gemini `responseMimeType: "application/json"` + `responseSchema` AND runtime `zod` validation.
- **SDK Typing Quirk:** `@google/genai@1.52.0` types `Schema.minItems` and `Schema.maxItems` as `string` (protobuf int64 JSON format, e.g., `minItems: '2'`), NOT `number`.
- Cap decoded PDF base64 payloads at `3.5 MB` (`MAX_PDF_DECODED_BYTES`) and reject oversized payloads with HTTP `413` (`PAYLOAD_TOO_LARGE`).

## 3. Deterministic Logic & Anti-Hallucination
- **Never delegate scoring math to the LLM.** Always compute weighted `/100` scores deterministically in TypeScript via `calculateDeterministicScore()`: `Math.round(sum((score / 5) * weight) * 10) / 10`.
- Run `runDeterministicComplianceChecks()` on exact metadata (`memberCount`, `prototypeUrl`, `pageCount`, `hasScreenshotInQ1`, `videoDurationSec`) before merging AI semantic issues.
- Forbid fabricated quotes in prompts: every `evidenceQuote` must appear verbatim in the submission; if absent, return `evidenceQuotes: []` and document the gap. Verify live Team C quotes against `DEMO_SUBMISSIONS`.
- Normalize extracted rubric weights via `normalizeRubricWeights()` so weights sum strictly to `100`.

## 4. Telemetry & Honest Error Mapping
- Compute `meta` strictly from actual `response.usageMetadata` (`promptTokenCount`, `candidatesTokenCount + thoughtsTokenCount`, `totalTokenCount`) using documented pricing constants (`$0.30 / 1M` input, `$2.50 / 1M` output, `25,500 VND/USD`). Never fabricate token counts or latency.
- Map errors to structured `{ error: { code, message, retryable } }` with HTTP `400`, `413`, `429`, `502`, or `503`.
- When `GEMINI_API_KEY` is absent, return HTTP `503` (`MISSING_API_KEY`) and report `BLOCKED / SKIPPED` — never fake a live AI pass.

## 5. Verification Steps
1. Run `npx tsc --noEmit` (expect exit code `0`).
2. Start `server/dev-api.ts` (`:3001`) and run `npx tsx scripts/test-api.ts`.
3. Confirm `TC1` (`400`), `TC1b` (`413`), deterministic math (`93.0`), and live `TC2`/`TC3`/`TC4` (`200` when key is configured).

## 6. Hard Prohibitions
- Do NOT use `any` in `api/_lib/*` or `api/*.ts`.
- Do NOT call `@google/genai` from `src/` (browser).
- Do NOT hardcode fake token counts, latency, or VND costs in fallback responses.
