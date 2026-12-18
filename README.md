# JudgeFlow AI — Evidence-Anchored Judging Copilot

> **Live Prototype:** https://judgeflow-ai-hack-hustly.vercel.app
> **Cuộc thi:** HACK@HUSTLY 2026 | **Hướng giải pháp:** Enhance & Expand hệ sinh thái **hustlyspace**

**JudgeFlow AI** là trợ lý AI chấm thi theo nguyên tắc **Human-in-the-Loop** (AI không thay thế giám khảo và không tự ý loại đội thi mù quáng), giúp Ban Tổ Chức (BTC) tự động hóa khâu trích xuất rubric từ PDF đề bài, kiểm duyệt quy chế (Compliance Gate), trích dẫn bằng chứng nguyên văn theo từng tiêu chí rubric để giám khảo quyết định điểm cuối 1–5, và chuyển hóa kết quả chấm thành **Thẻ phản hồi năng lực xác thực (Student Verified Feedback Card xuất PNG)** cho 100% đội thi sinh viên.

---

## 1. 5 Module MVP

| Bước | Module | Vai trò | Chức năng cốt lõi |
| --- | --- | --- | --- |
| 1 | **BTC Setup** | BTC Dashboard | Tải lên PDF thể lệ (≤ 3.5 MB) / dán văn bản / 1-Click Demo → Gemini 3.5 Flash-Lite trích xuất bảng 6 tiêu chí (tổng 100%) & quy định bắt buộc; cho phép BTC chỉnh sửa trực tiếp. |
| 2 | **Compliance Gate** | BTC Dashboard | Quản lý bài nộp (sẵn 3 đội mẫu synthetic + hỗ trợ thêm PDF/text tùy chỉnh), kết hợp kiểm tra metadata xác định và AI ngữ nghĩa để gắn nhãn `PASS / WARNING / FAIL` kèm lý do cụ thể. |
| 3 | **Judging Copilot** | BTC Dashboard | Màn hình 2 cột: đọc toàn văn bài nộp (bấm câu trích dẫn để tô sáng & cuộn tới đúng vị trí) + 6 thẻ tiêu chí kèm bằng chứng nguyên văn; giám khảo tự chọn điểm 1–5, tính điểm trọng số `/100` xác định và lưu `localStorage`. |
| 4 | **Feedback Card** | Cổng Sinh viên | Sinh Thẻ phản hồi năng lực có biểu đồ Radar SVG 6 tiêu chí, điểm xác thực `/100`, 2 điểm mạnh, 2 gợi ý cải thiện, Verified Skill Badges, xuất ảnh **PNG 2x** (`html-to-image`) và gợi ý 2 cuộc thi kế tiếp trên hustlyspace. |
| 5 | **6-Month Vision** | Tầm nhìn 6 tháng | Minh họa **Verified Talent Pool** ẩn danh tích lũy từ các thẻ phản hồi xác thực, có bộ lọc vai trò/điểm số và lộ trình thương mại hóa B2B 3 giai đoạn. |

---

## 2. Kiến trúc & Công nghệ

- **Frontend:** React 19, TypeScript (`strict: true`), Vite 6, Tailwind CSS v4, `lucide-react`, `html-to-image`, custom crisp SVG Radar Chart.
- **Backend / Serverless:** Vercel Node Serverless Functions (`api/*.ts`), local Express dev server (`server/dev-api.ts`) với Vite `/api` proxy.
- **AI & Validation:** `@google/genai` (`gemini-3.5-flash-lite` chạy hoàn toàn phía server), `zod` runtime schema validation, tính điểm trọng số xác định hoàn toàn bằng TypeScript (không giao phép toán cho LLM).

```text
┌─────────────────────────────┐         /api/*          ┌──────────────────────────────────┐
│   Browser (React + Vite)    │ ──────────────────────► │  Vercel Serverless Functions     │
│  - 5 MVP Modules            │                         │  (hoặc server/dev-api.ts local)  │
│  - SVG Radar + PNG Export   │ ◄────────────────────── │  - Zod Input/Output Validation   │
│  - localStorage State       │   JSON + Real Telemetry │  - Deterministic Rules & Math    │
└─────────────────────────────┘                         └────────────────┬─────────────────┘
                                                                         │ process.env.GEMINI_API_KEY
                                                                         ▼
                                                        ┌──────────────────────────────────┐
                                                        │ Google Gemini 3.5 Flash-Lite API │
                                                        │  - Multimodal PDF / Text         │
                                                        │  - Structured JSON Schema        │
                                                        └──────────────────────────────────┘
```

---

## 3. Hướng dẫn chạy Local (Windows / macOS / Linux)

**Yêu cầu:** Node.js `>= 20` và `npm`.

```bash
# 1. Cài đặt dependencies
npm install

# 2. Tạo file biến môi trường cục bộ từ mẫu (đã được .gitignore chặn)
cp .env.example .env.local
# Mở .env.local và điền GEMINI_API_KEY=<khóa_API_Gemini_của_bạn>

# 3. Chạy đồng thời API server (:3001) và Vite frontend (:5173)
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.

### Kiểm tra chất lượng & API tự động
```bash
# Kiểm tra TypeScript strict mode
npx tsc --noEmit

# Build production
npm run build

# Chạy bộ test API tự động (khi server/dev-api.ts đang chạy trên :3001)
npx tsx scripts/test-api.ts
```

---

## 4. Triển khai lên Vercel

1. Đẩy mã nguồn lên GitHub repository.
2. Truy cập [Vercel](https://vercel.com) → **Add New Project** → Import repository.
3. Trong mục **Environment Variables**, thêm biến:
   - **Key:** `GEMINI_API_KEY`
   - **Value:** `<khóa_API_Google_AI_Studio_của_bạn>`
4. Nhấn **Deploy**. Vercel tự động đọc `vercel.json` (build `dist/`, phục vụ `api/*.ts` với `maxDuration: 30` và bảo vệ `/api/*` khỏi SPA rewrite).
5. Kiểm tra nhanh sau khi deploy: mở `https://<domain-của-bạn>/api/health` → kỳ vọng trả về `{ "status": "ok", "geminiConfigured": true, ... }`.

---

## 5. Bảo mật & Quyền riêng tư Dữ liệu

- **API Key tuyệt đối chỉ ở phía Server:** Không bao giờ dùng tiền tố `VITE_` cho `GEMINI_API_KEY`; `.env` và `.env.*` bị chặn hoàn toàn bởi `.gitignore`.
- **Dữ liệu 100% Synthetic / Public:** Toàn bộ 3 bài nộp mẫu (`BotQuick`, `HustlyMatch`, `HustlyLens Studio`), danh mục 6 cuộc thi và hồ sơ Talent Pool trong `src/data/demoData.ts` là dữ liệu mô phỏng / công khai — **không sử dụng bất kỳ dữ liệu cá nhân thật nào của người dùng hustlyspace**.
- **Giới hạn kích thước PDF:** Kiểm soát chặt giới hạn `3.5 MB` (decoded) ở cả frontend và backend để tương thích ổn định với giới hạn payload của Vercel Serverless Functions.
