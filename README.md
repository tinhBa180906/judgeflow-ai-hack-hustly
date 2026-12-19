# JudgeFlow AI × hustlyspace

**Trợ lý Chấm thi Neo Bằng chứng theo nguyên tắc Human-in-the-Loop & Hệ thống Chuyển đổi Bài thi thành Tài sản Hồ sơ cho `hustlyspace.com`**

[![HACK@HUSTLY 2026](https://img.shields.io/badge/HACK%40HUSTLY-2026-8B5CF6?style=for-the-badge)](https://hustlyspace.com)
[![Direction: Enhance](https://img.shields.io/badge/Direction-Enhance-10B981?style=for-the-badge)](#)
[![Live Prototype](https://img.shields.io/badge/Live%20Demo-Vercel-09090B?style=for-the-badge&logo=vercel)](https://judgeflow-ai-hack-hustly.vercel.app)
[![AI Engine](https://img.shields.io/badge/AI-Gemini%203.5%20Flash--Lite-6366F1?style=for-the-badge)](https://ai.google.dev)

* **Đội thi:** **Gehihigipiticlixi** — HACK@HUSTLY 2026
* **Live Prototype:** [https://judgeflow-ai-hack-hustly.vercel.app](https://judgeflow-ai-hack-hustly.vercel.app)
* **Trạng thái API:** Live AI hoạt động trực tiếp trên cả 4 serverless endpoint (`/api/health`, `/api/extract-rubric`, `/api/evaluate-submission`, `/api/generate-feedback`)

---

## 1. Bối cảnh & Bằng chứng thực địa trên `hustlyspace.com`

Trải nghiệm thực tế ở cả **vai Sinh viên** và **vai Ban Tổ chức (BTC)** cho thấy `hustlyspace` đã làm tốt khâu khám phá và khởi tạo cuộc thi (thậm chí đã có AI đọc PDF tự điền thông tin và hệ thống gửi tự động `Via hustly + Email`), nhưng hành trình **đứt gãy ngay sau nút Đăng ký**:

| Chỉ số thực địa đo trên `hustlyspace.com` | Giá trị ghi nhận | Hệ quả trực tiếp |
| :--- | :---: | :--- |
| Cuộc thi thật đẩy nút `Register` ra link ngoài (`External link`) | **30 / 30 (100%)** | BTC kéo thí sinh sang Google Form / Drive / Discord để thu và chấm bài |
| Chuyển đổi trung bình trên BTC Dashboard | **4.951,2 views → 32,4 người (~0,65%)** | Lưu lượng lớn nhưng thất thoát ngay tại bước đăng ký & nộp bài |
| Cuộc thi đã kết thúc (`Completed`) | **165 / 217 (~76%)** | Thiếu vòng lặp giữ chân sau thi; tab `Feedback` chỉ là khảo sát 1 chiều cho BTC |
| Mục `Projects` trên nền tảng | **5 Active · 6 Completed · 2 Open roles** | Phần lớn là bài thử nghiệm; sinh viên thi xong không có đường đẩy bài sang hồ sơ |

---

## 2. Giải pháp: Luồng 5 bước khép kín (Obsidian Dark Craft)

**JudgeFlow AI** nối dài năng lực AI đọc PDF sẵn có của `hustlyspace` thành hạ tầng thi đấu khép kín, đồng bộ ngôn ngữ thiết kế tối **Obsidian Dark Craft** (`#09090B` / `#111216`, `Plus Jakarta Sans` + `JetBrains Mono`):

1. **Tab 1 — `BTC Setup` (Khởi tạo Rubric từ PDF thật):**
   * Tải lên trực tiếp file PDF thể lệ cuộc thi (kiểm chứng trực tiếp bằng `HACK@HUSTLY.pdf` 1.85 MB).
   * AI tự động bóc tách danh sách quy định kiểm duyệt (**`Bắt buộc`** / **`Cảnh báo`**) và bảng 6 tiêu chí chấm điểm full-width có tổng trọng số **100%**, cho phép BTC chỉnh sửa trực tiếp.
2. **Tab 2 — `Compliance Gate` (Cổng kiểm duyệt định dạng & ngữ nghĩa):**
   * Tự động sàng lọc lỗi quy cách (số trang, thời lượng video, link nộp bài) lẫn **lỗi ngữ nghĩa** mà kiểm tra thủ công/biểu mẫu không bắt được (như phát hiện bài nộp đề xuất thu thập dữ liệu riêng tư người dùng hay cảnh báo giải pháp chatbot hình thức).
   * Trích xuất sẵn câu bằng chứng nguyên văn cho các đội đạt chuẩn `PASS`.
3. **Tab 3 — `Judging Copilot` (Màn hình trọng tâm — Human-in-the-Loop):**
   * **Không để AI tự chấm điểm mù quáng:** AI chỉ trích xuất **nguyên văn câu bằng chứng** ứng với từng tiêu chí.
   * Giám khảo bấm vào thẻ trích dẫn bên phải → văn bản bài nộp bên trái **tự động cuộn và tô sáng màu tím** đúng đoạn gốc để đối chứng trong vài giây.
   * Giám khảo con người chốt điểm từ `1–5`; tổng điểm trọng số `/100` được tính **xác định 100% bằng code**.
4. **Tab 4 — `Verified Feedback Card` & `1-Click Publish to Projects`:**
   * Phát hành **Thẻ Năng lực Xác thực** (biểu đồ **Radar SVG 6 trục**, Verified Skill Badges, 2 điểm mạnh, 2 gợi ý cải thiện) qua đường ống `Via hustly + Email`, kèm xuất ảnh **PNG độ phân giải 2x** sắc nét không cắt mép để chia sẻ.
   * **`1-Click Publish to Projects & Profile`:** Biến bài thi đã thẩm định thành thẻ dự án **`Verified by Organizer`** trên mục `Projects` mà không cần nhập lại tay (0 chi phí AI phát sinh), tích hợp công tắc **ẩn điểm chi tiết/gợi ý cải thiện** (bảo vệ quyền riêng tư cho ~80% đội không đoạt giải), công tắc mở tuyển thành viên (**`Open roles`**), và **Modal xem trước `hustlyspace Projects`**.
   * Gợi ý 2 cuộc thi công khai kế tiếp phù hợp nhất để giữ chân thí sinh.
5. **Tab 5 — `6-Month Vision` (Verified Talent Pool):**
   * Đồng bộ trực tiếp hồ sơ thí sinh vừa chấm lên **Verified Talent Pool**, hỗ trợ lọc theo ngưỡng điểm (`≥ 85 điểm`) giúp nhà tuyển dụng tìm đúng nhân tài dựa trên bằng chứng thực chiến thay vì CV tự khai.

---

## 3. Hiệu năng & Chi phí AI đo thực tế (Production Telemetry)

Đo trực tiếp trên bản deploy Vercel với model **`gemini-3.5-flash-lite`**:

| Bước xử lý AI | Thời gian phản hồi thực đo | Token tiêu thụ | Chi phí ước tính |
| :--- | :---: | :---: | :---: |
| Trích xuất Rubric từ PDF `HACK@HUSTLY.pdf` (1.85 MB) | ~3.1s – 12s | ~8.090 tokens | **~129 – 135 VNĐ / cuộc thi** |
| Compliance Gate + Trích dẫn bằng chứng (`BotQuick` / `HustlyLens`) | ~4.5s – 8.1s | ~4.270 – 4.784 tokens | **~128 – 156 VNĐ / bài nộp** |
| Sinh Verified Feedback Card cá nhân hóa | ~3s – 5s | ~1.500 – 2.800 tokens | **~35 – 55 VNĐ / bài nộp** |
| **Tổng chi phí trọn gói mỗi bài nộp** | — | — | **~185 – 198 VNĐ / bài (< 20.000 VNĐ / 100 đội)** |

* **Khả năng tích hợp:** Gắn trực tiếp thành 2 tab mới trong BTC Dashboard + nối vào trigger `When the competition ends` sẵn có, thời gian đưa lên production ước tính **6–8 tuần**.
* **Mô hình kinh doanh:** Freemium B2B — miễn phí cho CLB nhỏ (`≤ 30` đội) để kéo BTC bỏ link ngoài, thu phí gói Pro (`500K–2 triệu VNĐ/cuộc thi`) cho cuộc thi quy mô lớn / doanh nghiệp tài trợ, mở rộng doanh thu tuyển dụng từ **Verified Talent Pool**.

---

## 4. Kiến trúc & Công nghệ

* **Frontend:** React 19, TypeScript (`strict: true`), Vite 6, Tailwind CSS v4, `lucide-react`, `html-to-image` (xuất PNG 2x khóa kích thước), Custom SVG Radar Chart (`viewBox="0 0 460 320"`).
* **Backend / Serverless:** Vercel Serverless Functions (`api/*.ts` chạy Node ESM) + Express local dev server (`server/dev-api.ts`), tích hợp `@google/genai` (`gemini-3.5-flash-lite`) và `zod` runtime schema validation.
* **Bảo toàn trạng thái & trải nghiệm:** Lưu trạng thái chấm thi & xuất bản `Projects` theo `submission.id` trong `localStorage`, thanh Telemetry hiển thị minh bạch model, độ trễ, token và chi phí VNĐ cho từng lần gọi AI.

---

## 5. Cấu trúc dự án

```text
judgeflow-ai/
├── api/                         # Vercel Serverless AI endpoints (Node ESM)
│   ├── _lib/                    # Gemini client, Zod schemas, catalog & HTTP helpers
│   ├── health.ts                # Kiểm tra trạng thái & model cấu hình
│   ├── extract-rubric.ts        # Bóc tách Rubric & quy tắc từ PDF/text
│   ├── evaluate-submission.ts   # Compliance Gate & neo trích dẫn bằng chứng
│   └── generate-feedback.ts     # Sinh Verified Feedback Card & gợi ý cuộc thi
├── server/                      # Express dev server cục bộ (proxy /api)
├── scripts/                     # Bộ kiểm thử API tự động (test-api.ts)
├── src/
│   ├── components/              # RadarChartSvg, StatusBadge, TelemetryBadge, ErrorBanner
│   ├── context/                 # Quản lý state luồng chấm thi & tính điểm xác định
│   ├── data/                    # Dữ liệu mẫu giả lập (BotQuick, HustlyLens Studio...)
│   ├── pages/                   # 5 Tab chính: BTCSetup, ComplianceGate, JudgingCopilot, FeedbackCard, SixMonthVision
│   ├── services/                # Client gọi API & chuẩn hóa kết quả
│   └── types/                   # TypeScript interfaces
├── index.html                   # Nạp Plus Jakarta Sans, JetBrains Mono & nền #09090B
└── vercel.json                  # Cấu hình routing & maxDuration serverless
```

---

## 6. Hướng dẫn chạy Local & Triển khai Vercel

**Yêu cầu:** Node.js `>= 20` và `npm`.

```bash
# 1. Cài đặt dependencies
npm install

# 2. Tạo file biến môi trường cục bộ từ mẫu (đã được .gitignore chặn)
cp .env.example .env.local
# Điền GEMINI_API_KEY=<khóa_API_Google_AI_Studio_của_bạn> vào .env.local

# 3. Chạy đồng thời API server (:3001) và Vite frontend (:5173)
npm run dev
```

* **Triển khai Vercel:** Import GitHub repository → thêm Environment Variable `GEMINI_API_KEY` → Deploy. Xác nhận `GET https://<domain>/api/health` trả về `{ "status": "ok", "geminiConfigured": true }`.

---

## 7. Bảo mật & Quyền riêng tư Dữ liệu

* **API Key tuyệt đối phía Server:** Không bao giờ dùng tiền tố `VITE_` cho `GEMINI_API_KEY`; `.env` và `.env.*` bị chặn hoàn toàn bởi `.gitignore`.
* **100% Dữ liệu Synthetic / Public:** Toàn bộ 3 đội mẫu (`BotQuick`, `HustlyMatch`, `HustlyLens Studio`), danh mục cuộc thi và hồ sơ Talent Pool trong `src/data/demoData.ts` là dữ liệu mô phỏng / công khai — **không sử dụng bất kỳ dữ liệu cá nhân thật nào của người dùng `hustlyspace`**.
* **Giới hạn PDF an toàn:** Kiểm soát kích thước tối đa `3.5 MB` (decoded) ở cả frontend và backend để tương thích ổn định với Vercel Serverless Functions.
