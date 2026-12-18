---
name: judgeflow-ui-png-qa
description: >-
  Use this skill when editing src/pages/*, src/components/*, src/context/*, src/index.css,
  or running UI, accessibility, responsive layout, and PNG export QA for JudgeFlow AI.
---

# JudgeFlow AI Frontend UI & PNG Export QA

Maintain a crisp, zero-dead-end 5-module SaaS experience across desktop (`1280px`–`1440px`) and tablet viewports.

## 1. Key Files & Scope
- `src/index.css` — Tailwind CSS v4 import + brand CSS custom properties.
- `src/context/JudgeFlowContext.tsx` — unified state, `localStorage` persistence (`judgeflow_ai_state_v1`), `computeWeightedScore100()`, and `resetDemoData()`.
- `src/components/` — `RadarChartSvg.tsx`, `TelemetryBadge.tsx`, `StatusBadge.tsx`, `ErrorBanner.tsx`.
- `src/pages/` — `BTCSetupPage`, `ComplianceGatePage`, `JudgingCopilotPage`, `FeedbackCardPage`, `SixMonthVisionPage`.

## 2. Tech & Styling Standards
- Enforce TypeScript `strict: true` with zero `any` and zero unused locals/parameters.
- Use Tailwind CSS v4 via `@tailwindcss/vite` (`@import "tailwindcss";` in `src/index.css`). Do not add legacy v3 `postcss.config.js` or `tailwind.config.js`.
- Keep brand tokens as CSS variables in `src/index.css` (`--jf-navy: #0F2942`, `--jf-accent: #E85D3F`, `--jf-surface: #F8FAFC`) for fast re-theming.

## 3. Hero UX & Security Rules
- **Human-in-the-Loop Framing:** Keep the prominent banner in `JudgingCopilotPage.tsx` stating that AI extracts verbatim evidence while human judges decide final `1–5` scores.
- **Safe Quote Highlighting:** Render highlighted quotes strictly via pure React JSX string slicing (`<mark className="jf-highlight-quote">`) — never use `dangerouslySetInnerHTML`.
- **Dual Demo + Real Input Flows:** Keep both 1-Click Demo flows (preloaded official HACK@HUSTLY rubric + 3 synthetic teams) AND real custom PDF (`<= 3.5 MB` via `fileToBase64`) / pasted text inputs working end-to-end.
- **Honest Error States:** On failed API calls (`503`, `413`, `429`, network error), render `ErrorBanner` with actionable Vietnamese guidance and a working Retry button. Never fabricate fake AI responses.

## 4. Radar Chart & 2x PNG Export (`FeedbackCardPage.tsx`)
- Keep `RadarChartSvg.tsx` as pure custom SVG (avoid `recharts@2.x` to prevent React 19 console warnings and keep `dist/` lean).
- Export the Verified Feedback Card with `toPng` (`html-to-image`) using `pixelRatio: 2`, `cacheBust: true`, and `backgroundColor: '#FFFFFF'`.
- Verify Vietnamese diacritics render crisply, no card clipping occurs, and exactly 2 strengths, 2 improvements, and 2 recommended competitions appear.

## 5. QA Verification Checklist
1. Confirm zero dead `onClick` handlers or placeholder stubs across all 5 pages.
2. Run `npx tsc --noEmit` and `npm run build` (expect exit code `0`).
3. Verify zero browser console errors during the 5-step walkthrough and PNG download at `1280px`–`1440px`.

## 6. Hard Prohibitions
- Do NOT introduce `any`, `dangerouslySetInnerHTML`, or unguarded `localStorage` calls.
- Do NOT replace `RadarChartSvg.tsx` with `recharts@2.x` without resolving React 19 warnings and verifying 2x PNG export.
- Do NOT remove the `Reset Demo` header control or `/api/health` status pill.
