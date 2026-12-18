---
name: hack-hustly-security-privacy
description: >-
  Use this skill when creating .env* files, touching src/data/demoData.ts, preparing commits,
  writing README or reports, or auditing API key security and HACK@HUSTLY 2026 data privacy.
---

# HACK@HUSTLY 2026 Security & Data Privacy Guardrails

Prevent secret leakage and enforce strict competition data-privacy rules across the entire repository.

## 1. Secret & API Key Protection
- **Never** print, `echo`, `cat`, log, or write the value of `GEMINI_API_KEY` or any `AIza*` Google API key into stdout, test reports, markdown docs, or commits.
- **Never** prefix `GEMINI_API_KEY` with `VITE_`.
- **Zero frontend references:** Do not include the literal strings `GEMINI_API_KEY`, `VITE_GEMINI_API_KEY`, or any `AIza*` key anywhere in `src/`, `index.html`, or `dist/` (not even inside UI error helper text).
- Keep `.env.example` containing placeholder variable names only (`GEMINI_API_KEY=your_gemini_api_key_here`).

## 2. Git Hygiene (`.gitignore`)
- Verify `.gitignore` strictly blocks `.env`, `.env.*` (with `!.env.example` exception), `node_modules/`, `dist/`, `.vercel/`, and any temporary bundle directories.
- Before any commit or push, verify `git ls-files ".env" ".env.*"` returns ONLY `.env.example` (never `.env.local` or `.env`).
- Never stage or commit temporary build/bundle folders (e.g., `.vercel-bundle-check/`).

## 3. Competition Data Privacy (HACK@HUSTLY 2026)
- **Strictly NO real personal data (PII)** of hustlyspace users anywhere in `src/data/demoData.ts`, `scripts/test-api.ts`, screenshots, or reports.
- Use ONLY official public HACK@HUSTLY 2026 rules and 100% synthetic/anonymized data:
  - Demo teams: `BotQuick`, `HustlyMatch`, `HustlyLens Studio` (clearly labeled synthetic).
  - Talent Pool profiles: anonymized aliases (`Candidate #HL-*`).
  - Next competitions: curated public Vietnamese youth competition catalog.

## 4. Mandatory Pre-Commit Security Scan (PowerShell)
1. Check tracked env files:
   `git ls-files ".env" ".env.*" | Where-Object { $_ -ne ".env.example" }` → expect empty.
2. Scan `src/`, `index.html`, and `dist/` for `GEMINI_API_KEY|VITE_GEMINI_API_KEY|AIza[0-9A-Za-z_-]{10,}` → expect `0` matches.
3. Scan all workspace source files (excluding `node_modules/`, `.git/`, `dist/`) for `AIza[0-9A-Za-z_-]{10,}` → expect `0` matches.
4. Run `git status --short` and confirm no secret files or temp artifacts are untracked or staged.

## 5. Incident Response Rule
- If any secret string or real user PII is ever detected in a diff or report, stop immediately, remove it before committing, and warn the user to rotate the exposed key.
- Never bypass `.gitignore` with `git add -f` on `.env*` files.
- Always confirm `README.md` and `project-management/` docs contain zero internal credentials before pushing publicly.
