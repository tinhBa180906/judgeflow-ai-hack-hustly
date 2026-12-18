# AG-04b Live Gemini API E2E Verification Report

- **Date:** 2026-12-18 (09:43 +07:00)
- **Task ID:** `T-04b`
- **Status:** `COMPLETED` (`PASS`)
- **Live Model Used:** `gemini-3.5-flash-lite` *(auto-migrated from `gemini-2.5-flash` after Google API returned `404 NOT_FOUND` stating `models/gemini-2.5-flash is no longer available to new users. Please update your code to use models/gemini-3.5-flash-lite`)*

## 1. Environment & Health Verification
- `.env.local`: Present (`70 bytes`), properly ignored by `.gitignore` (absent from `git status --short`).
- `GET http://localhost:3001/api/health`:
```json
{"status":"ok","service":"JudgeFlow AI API","geminiConfigured":true,"timestamp":"2026-12-18T02:42:34.095Z"}
```

## 2. Verbatim Live Test Output (`npx tsx scripts/test-api.ts`)
```text
[JudgeFlow API] Local dev server listening on http://localhost:3001 (geminiConfigured=true)
HEALTH_JSON={"status":"ok","service":"JudgeFlow AI API","geminiConfigured":true,"timestamp":"2026-12-18T02:42:34.095Z"}
====================================================================
JudgeFlow AI — AG-02 Automated API Verification Suite
Target API Base: http://localhost:3001
====================================================================

[HEALTH] HTTP 200 | status=ok | geminiConfigured=true

[UNIT: DETERMINISTIC SCORE MATH] PASS | [5,4,5,4,5,5] with [25,20,20,15,10,10] => totalScore100=93.0

[TC1: VALIDATION EMPTY PAYLOAD] PASS | HTTP 400 | code=VALIDATION_ERROR | message="Cần cung cấp ít nhất pdfBase64 hoặc text của thể lệ cuộc thi."
[TC1b: OVERSIZED PDF GUARD] PASS | HTTP 413 | code=PAYLOAD_TOO_LARGE | message="File PDF quá lớn (3.62 MB). Giới hạn tối đa là 3.5 MB để tương thích Vercel Serverless Functions. Vui lòng nén PDF hoặc dán nội dung văn bản."

--- RUNNING LIVE GEMINI 2.5 FLASH API TESTS ---

[TC2: POST /api/extract-rubric] PASS | HTTP 200 | criteria=6 | weightSum=100% | rules=6
   Telemetry: model=gemini-3.5-flash-lite | latency=11570ms | tokens=1060in/1246out (2306 total) | cost=$0.003433 (~87.54 VND)

[TC3a: POST /api/evaluate-submission (Team A — BotQuick)] PASS | HTTP 200 | overallStatus=FAIL | issues=5
   Telemetry: latency=5172ms | tokens=2619in/1902out (4521 total) | cost=$0.005541 (~141.3 VND)
   Team A Compliance Issues Excerpt:
     - [FAIL] (rule-prototype-line-1) Thiếu link prototype tương tác ở dòng đầu tiên của Founder Memo.
     - [FAIL] (rule-memo-1-page) Founder Memo dài 2 trang A4, vượt quá giới hạn tối đa 1 trang A4.
     - [FAIL] (rule-memo-1-page) Câu 1 không đính kèm ảnh chụp màn hình sản phẩm thật theo yêu cầu bắt buộc.
     - [FAIL] (rule-demo-video-3min) Thời lượng video demo là 215 giây, vượt giới hạn tối đa 180 giây (3 phút).
     - [FAIL] (rule-no-private-data) Nhóm đề xuất sử dụng dữ liệu tin nhắn riêng tư và lịch sử nộp bài thật của sinh viên để fine-tune.

[TC3b: POST /api/evaluate-submission (Team C — HustlyLens Studio)] PASS | HTTP 200 | overallStatus=PASS | criteriaWithQuotes=6/6
   Telemetry: latency=6349ms | tokens=2707in/1876out (4583 total) | cost=$0.005502 (~140.3 VND)
   Sample Criterion Evidence (Tính thực tế, weight 25%):
     Quote [Câu 4: Tính thực tế, chi phí & lộ trình 6 tuần]: "Tích hợp trực tiếp dạng module API bổ trợ vào luồng quản lý cuộc thi của hustlyspace bằng dữ liệu bài nộp sẵn có trên hệ thống"
     Guidance: Kiểm tra kỹ lộ trình kỹ thuật 6 tuần và cách module API kết nối với hệ thống hiện tại của hustlyspace.
   Team C Quote-Grounding Audit: 4/7 exact verbatim substring matches
     - [EXACT MATCH] (Tính thực tế / Câu 4: Tính thực tế, chi phí & lộ trình 6 tuần): "Tích hợp trực tiếp dạng module API bổ trợ vào luồng quản lý cuộc thi của hustlyspace bằng dữ liệu bài nộp sẵn có trên hệ thống"
     - [EXACT MATCH] (Tính thực tế / Câu 4: Tính thực tế, chi phí & lộ trình 6 tuần): "Với Gemini 2.5 Flash, chi phí xử lý ước tính dưới 150 VNĐ/bài nộp (chưa tới 15.000 VNĐ cho cuộc thi 100 đội). Lộ trình ship MVP vào production trong 6 tuần"
     - [NOT EXACT] (Insight / Câu 1: Điểm nghẽn thực tế trên hustlyspace): "Phỏng vấn mô phỏng 6 trưởng BTC CLB đại học và 18 sinh viên tham gia thi: (1) BTC tốn trung bình 4–6 giờ chỉ để lọc bài sai quy chế... (2) 89% sinh viên bị loại ở vòng sơ loại không nhận được bất kỳ nhận xét nào"

[TC4: POST /api/generate-feedback] PASS | HTTP 200 | totalScore100=93.0 | strengths=2 | improvements=2 | nextCompetitions=2
   Telemetry: latency=3724ms | tokens=2284in/425out (2709 total) | cost=$0.001748 (~44.57 VND)
   Verified Badges: Product Excellence, AI Prototyping Master, Practicality Expert, Strategic Visionary
   Next Competitions: VietAI Student Builders Challenge 2027 (Tech/AI) | Campus Startup Launchpad 2027 (Startup)

====================================================================
ALL LIVE TESTS PASSED! Estimated end-to-end cost per submission (eval + feedback): ~184.87 VND
====================================================================
```

## 3. Real Cost & Latency Summary
| Endpoint | Model | Latency (s) | Prompt Tokens | Output Tokens | Total Tokens | Estimated Cost (VND) |
| --- | --- | --- | --- | --- | --- | --- |
| `POST /api/extract-rubric` | `gemini-3.5-flash-lite` | 11.57s | 1,060 | 1,246 | 2,306 | ~87.54 VNĐ |
| `POST /api/evaluate-submission` (Team A) | `gemini-3.5-flash-lite` | 5.17s | 2,619 | 1,902 | 4,521 | ~141.30 VNĐ |
| `POST /api/evaluate-submission` (Team C) | `gemini-3.5-flash-lite` | 6.35s | 2,707 | 1,876 | 4,583 | ~140.30 VNĐ |
| `POST /api/generate-feedback` (Team C) | `gemini-3.5-flash-lite` | 3.72s | 2,284 | 425 | 2,709 | ~44.57 VNĐ |

- **End-to-end per submission (evaluate + feedback):** ~`184.87 VNĐ` (`~10.07s` total AI time).

## 4. Fixes Applied During Live Verification
1. `api/_lib/gemini.ts`:
   - Updated default model to `gemini-3.5-flash-lite` (configurable via `process.env.GEMINI_MODEL`) because Google Gemini API deprecated `gemini-2.5-flash` for new users (`404 NOT_FOUND`).
   - Removed legacy `thinkingConfig: { thinkingBudget: 0 }` which caused `400 INVALID_ARGUMENT` on `gemini-3.5-flash-lite`.
   - Added automatic 2-retry short backoff (`1.5s`, `3.0s`) for transient `503 UNAVAILABLE` high-demand spikes.
2. `scripts/test-api.ts`:
   - Added automated Team C substring quote-grounding audit and error body diagnostics.
