# MVP Scope — JudgeFlow AI

- **Date:** 2026-12-17
- **Status:** `CONFIRMED`

## 5 Core MVP Modules
1. **BTC Setup (`CONFIRMED`)**
   - Upload competition guideline PDF.
   - AI extracts structured judging rubric (6 criteria, weights, descriptors) and mandatory compliance requirements.
2. **Compliance Gate Dashboard (`CONFIRMED`)**
   - Display list of submitted teams and their compliance status (`PASS`, `WARNING`, `FAIL`).
   - Highlight detected rule violations with explicit explanations.
3. **Evidence-Anchored Judging Copilot (`CONFIRMED`)**
   - Review team submission content alongside verbatim AI-extracted evidence quotes mapped to each of the 6 criteria.
   - Human judge adjusts scores (1–5) per criterion, adds notes, and saves the final human decision.
4. **Student Verified Feedback Card (`CONFIRMED`)**
   - Render 6-criterion radar chart (`recharts`).
   - Show 2 key strengths, 2 actionable improvement suggestions, and recommended next competitions.
   - Export card as a high-resolution PNG (`html-to-image`).
5. **Six-Month Vision (`PROPOSED` / Showcase)**
   - Demonstrate the Verified Talent Pool concept and recruiter-matching workflow powered by verified competition feedback cards.

## Out of Scope for MVP (`CONFIRMED`)
- Full database/ORM persistence (e.g., Prisma, Firebase, Supabase) — deferred to post-hackathon roadmap.
- Multi-tenant authentication & payment billing.
