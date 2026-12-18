---
name: pm-evidence-gate
description: >-
  Use this skill when completing any Antigravity task, updating project-management/ files,
  writing test or audit reports, or reporting delivery status for JudgeFlow AI.
---

# Project Management Evidence Gate (JudgeFlow AI)

Ensure every milestone in `project-management/` is backed by verbatim execution evidence and honest status labels.

## 1. Honest Status Vocabulary
Use only accurate, evidence-backed status labels across all project docs:
- `CONFIRMED` / `COMPLETED`: Verified with real command output (exit code `0`, HTTP `200`, or clean scan).
- `IN PROGRESS`: Actively being implemented or partially verified.
- `BLOCKED (<REASON>)`: Explicitly blocked by a real external dependency (e.g., `BLOCKED (MISSING_API_KEY)`).
- `UNVERIFIED` / `PROPOSED`: Not yet executed or tested.
- **Never mark a task complete or fabricate outputs** when a live test was skipped or blocked.

## 2. Core Project-Management Files to Sync
When finishing a task, update only the relevant entries in:
1. `project-management/01-project-context/PROJECT_STATUS.md` — current phase & milestone table.
2. `project-management/04-task-management/MASTER_TASK_BOARD.md` — task row status.
3. `project-management/06-agent-prompts/AGENT_EXECUTION_LOG.md` — append a dated execution entry (never erase prior history).
4. `project-management/07-test-reports/<AG-XX>_*_REPORT.md` — save verbatim terminal outputs for verification tasks.
5. `project-management/09-submission/SUBMISSION_CHECKLIST.md` — check off only verified items.

## 3. Report & Evidence Standards
- Include exact files created/modified with clickable `file:///` links.
- Quote verbatim outputs of `npx tsc --noEmit`, `npm run build`, `scripts/test-api.ts`, or security scans.
- Explicitly list detected risks, blockers, and the exact next concrete action for the developer or next AG prompt.
- Never overwrite or delete historical entries in `DECISION_LOG.md`, `RISK_REGISTER.md`, or `AGENT_EXECUTION_LOG.md`.

## 4. Final Sanity Check
1. Confirm every file linked in the final report exists at the stated path.
2. Confirm `git status --short` matches the exact list of files claimed in the report.
3. Confirm no API keys or secrets appear anywhere in newly written reports or logs.

## 5. Hard Prohibitions
- Do NOT mark `T-04b` or any live AI task `COMPLETED` when `GET /api/health` reports `geminiConfigured: false`.
- Do NOT delete or truncate previous test reports in `project-management/07-test-reports/`.
- Do NOT summarize skipped tests as passed.
