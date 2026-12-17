# Project Context — JudgeFlow AI

- **Date:** 2026-12-17
- **Status:** `CONFIRMED`
- **Competition:** HACK@HUSTLY 2026
- **Internal Submission Deadline:** 19:00, 19/12/2026 (`CONFIRMED`)

## 1. Product Mission
**JudgeFlow AI** is an AI Copilot built for hackathon & competition organizers (BTC) and judges:
1. Extract structured judging rubrics and mandatory compliance rules directly from competition guideline PDFs.
2. Screen team submissions through an automated **Compliance Gate** that flags rule violations with concrete reasons.
3. Assist human judges via an **Evidence-Anchored Judging Copilot** (human-in-the-loop: AI surfaces verbatim evidence quotes per criterion, while judges retain 100% control over 1–5 scoring and final decisions).
4. Generate a **Student Verified Feedback Card** (6-criterion radar chart, 2 strengths, 2 improvement suggestions, exportable to PNG, plus next-competition recommendations).
5. Illustrate a **Six-Month Vision** for a Verified Talent Pool connecting top performers with recruiters.

## 2. Core Principles
- **Human-in-the-Loop (`CONFIRMED`):** AI assists with extraction, compliance screening, and verbatim evidence anchoring; AI never replaces human judges.
- **Clean-Room Build (`CONFIRMED`):** All source code and documentation are created fresh within HACK@HUSTLY 2026.
- **Security First (`CONFIRMED`):** Google Gemini API (`gemini-2.5-flash`) is invoked strictly server-side inside `/api/*` using `process.env.GEMINI_API_KEY`.
