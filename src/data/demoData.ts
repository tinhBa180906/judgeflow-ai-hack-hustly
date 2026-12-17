import type {
  CompetitionRubric,
  PublicCompetitionItem,
  Submission,
  TalentPoolProfile,
} from '../types/judgeflow.ts';

/**
 * Official public HACK@HUSTLY 2026 judging rubric & mandatory compliance rules.
 * Weights strictly sum to 100%.
 */
export const OFFICIAL_HACK_HUSTLY_RUBRIC: CompetitionRubric = {
  competitionName: 'HACK@HUSTLY 2026',
  organizer: 'hustlyspace',
  summary:
    'Cuộc thi xây dựng giải pháp ứng dụng AI thực tế cho hệ sinh thái hustlyspace theo 1 trong 3 hướng: Enhance (Nâng cấp), Expand (Mở rộng), hoặc Pivot (Đổi mới mô hình). Đánh giá dựa trên 6 tiêu chí trọng số tổng 100% và các quy định hợp lệ bắt buộc.',
  mandatoryRules: [
    {
      id: 'rule-team-size',
      title: 'Quy mô đội thi 2–3 thành viên',
      description: 'Mỗi đội thi phải có từ 2 đến 3 thành viên hợp lệ.',
      severity: 'FAIL',
    },
    {
      id: 'rule-prototype-line-1',
      title: 'Link Prototype ở dòng 1 của Founder Memo',
      description:
        'Dòng đầu tiên của Founder Memo phải chứa link prototype tương tác được (không chấp nhận slide tĩnh).',
      severity: 'FAIL',
    },
    {
      id: 'rule-memo-1-page',
      title: 'Founder Memo tối đa 1 trang A4, đủ 5 câu hỏi',
      description:
        'Founder Memo không vượt quá 1 trang A4 và trả lời đầy đủ 5 câu hỏi bắt buộc; Câu 1 bắt buộc có ảnh chụp màn hình sản phẩm thật.',
      severity: 'FAIL',
    },
    {
      id: 'rule-demo-video-3min',
      title: 'Video demo tối đa 3 phút (180 giây)',
      description: 'Thời lượng video demo không được vượt quá 180 giây.',
      severity: 'FAIL',
    },
    {
      id: 'rule-direction-ai',
      title: 'Chọn 1 trong 3 hướng & ứng dụng AI thực chất',
      description:
        'Giải pháp phải chọn rõ 1 hướng (Enhance / Expand / Pivot) và AI đóng vai trò cốt lõi, không phải chatbot gắn thêm hình thức.',
      severity: 'WARNING',
    },
    {
      id: 'rule-no-private-data',
      title: 'Không sử dụng dữ liệu cá nhân thật của người dùng hustlyspace',
      description:
        'Chỉ được sử dụng dữ liệu công khai hoặc dữ liệu mô phỏng (synthetic/mock data), tuyệt đối không dùng dữ liệu riêng tư.',
      severity: 'FAIL',
    },
  ],
  criteria: [
    {
      id: 'practicality',
      name: 'Tính thực tế',
      weight: 25,
      description: 'Mức độ khả thi khi tích hợp vào hustlyspace về nguồn lực, dữ liệu, chi phí và thời gian triển khai.',
      level1: 'Cần nguồn lực hoặc dữ liệu hustlyspace không có, khó triển khai',
      level3: 'Triển khai được nhưng cần làm lại nhiều',
      level5: 'Gắn vào hustlyspace được ngay, chi phí hợp lý, ship được trong 1–3 tháng',
    },
    {
      id: 'insight',
      name: 'Insight',
      weight: 20,
      description: 'Độ sâu của phát hiện vấn đề và mức độ thuyết phục của bằng chứng thực tế từ người dùng.',
      level1: 'Vấn đề hiển nhiên, team đã biết sẵn',
      level3: 'Có góc nhìn hợp lý, có bằng chứng từ người dùng',
      level5: 'Thấy được điều team chưa thấy, có bằng chứng thuyết phục (phỏng vấn, số liệu)',
    },
    {
      id: 'vision',
      name: 'Tầm nhìn',
      weight: 20,
      description: 'Độ rõ ràng về tệp người dùng, mô hình tăng trưởng, khả năng thương mại hóa và sự phù hợp dài hạn.',
      level1: 'Không rõ ai dùng, không rõ hướng đi tiếp',
      level3: 'Rõ người dùng, có hướng phát triển',
      level5: 'Có vòng lặp tăng trưởng, có người trả tiền, hợp với hướng dài hạn của hustlyspace',
    },
    {
      id: 'creativity',
      name: 'Sáng tạo',
      weight: 15,
      description: 'Tính mới trong cách tiếp cận bài toán, khác biệt so với các tính năng sao chép thông thường.',
      level1: 'Sao chép tính năng có sẵn ở nơi khác',
      level3: 'Có điểm mới trong ý tưởng hoặc cách làm',
      level5: 'Cách tiếp cận chưa ai làm, khiến giám khảo phải nghĩ lại về bài toán',
    },
    {
      id: 'product-understanding',
      name: 'Hiểu sản phẩm',
      weight: 10,
      description: 'Mức độ trải nghiệm thực tế sản phẩm hustlyspace ở cả góc nhìn sinh viên lẫn BTC.',
      level1: 'Chỉ đọc landing page, vấn đề nêu ra chung chung',
      level3: 'Đã dùng thật, chỉ ra 1–2 điểm nghẽn kèm ảnh chụp',
      level5: 'Dùng cả vai sinh viên lẫn vai BTC, hiểu vì sao điểm nghẽn tồn tại',
    },
    {
      id: 'prototype-ai',
      name: 'Prototype & AI',
      weight: 10,
      description: 'Chất lượng bản chạy thử tương tác và vai trò không thể thay thế của AI trong luồng sản phẩm.',
      level1: 'Flow đứt đoạn, nhiều màn hình không bấm được; AI chỉ là chatbot gắn thêm',
      level3: 'Đi hết flow chính, AI có vai trò rõ ràng (có thể mô phỏng)',
      level5: 'Dùng được thật, AI chạy với dữ liệu thật; bỏ AI đi thì ý tưởng không còn',
    },
  ],
};

/**
 * Curated public Vietnamese youth competition catalog inspired by hustlyspace categories.
 * 100% public/synthetic catalog for Module 4 (Student Verified Feedback Card) recommendations.
 */
export const PUBLIC_COMPETITION_CATALOG: PublicCompetitionItem[] = [
  {
    id: 'comp-vietai-builders-2027',
    name: 'VietAI Student Builders Challenge 2027',
    organizer: 'Cộng đồng Kỹ sư AI Việt Nam',
    category: 'Tech/AI',
    timeline: 'Q1 2027 (Tháng 02 – 03/2027)',
    targetAudience: 'Sinh viên CNTT, AI & Product Builders toàn quốc',
    description:
      'Cuộc thi xây dựng sản phẩm AI ứng dụng thực tế với yêu cầu đo lường độ chính xác, chi phí vận hành và triển khai live demo.',
    url: 'https://hustly.space/competitions/vietai-builders-2027',
  },
  {
    id: 'comp-vn-business-case-2027',
    name: 'Vietnam Youth Business Case Competition 2027',
    organizer: 'Liên minh CLB Kinh doanh Sinh viên',
    category: 'Business Case',
    timeline: 'Q1 2027 (Tháng 03/2027)',
    targetAudience: 'Sinh viên Kinh tế, Chiến lược & Công nghệ',
    description:
      'Giải bài toán tăng trưởng doanh thu, mô hình định giá B2B/B2C và tối ưu vận hành cho các doanh nghiệp công nghệ tại Việt Nam.',
    url: 'https://hustly.space/competitions/vn-business-case-2027',
  },
  {
    id: 'comp-ux-product-sprint-2027',
    name: 'UX & Product Discovery Sprint 2027',
    organizer: 'Vietnam Product Design Guild',
    category: 'Product Design',
    timeline: 'Q2 2027 (Tháng 04/2027)',
    targetAudience: 'Product Designer, PM trẻ & UX Researcher',
    description:
      'Tập trung vào nghiên cứu người dùng thực tế, kiểm chứng điểm nghẽn trải nghiệm đa vai trò và thiết kế luồng tương tác mượt mà.',
    url: 'https://hustly.space/competitions/ux-product-sprint-2027',
  },
  {
    id: 'comp-applied-research-symposium-2027',
    name: 'Student Applied AI & HCI Research Symposium 2027',
    organizer: 'Mạng lưới Phòng thí nghiệm Đại học Việt Nam',
    category: 'Research',
    timeline: 'Q2 2027 (Tháng 05/2027)',
    targetAudience: 'Nhóm nghiên cứu sinh viên về AI, NLP & Human-in-the-loop',
    description:
      'Sân chơi công bố nghiên cứu ứng dụng về AI đáng tin cậy, trích dẫn bằng chứng nguyên văn và đánh giá định lượng.',
    url: 'https://hustly.space/competitions/applied-ai-hci-2027',
  },
  {
    id: 'comp-campus-startup-launchpad-2027',
    name: 'Campus Startup Launchpad 2027',
    organizer: 'Trung tâm Hỗ trợ Khởi nghiệp Sinh viên',
    category: 'Startup',
    timeline: 'Q2 2027 (Tháng 05 – 06/2027)',
    targetAudience: 'Đội ngũ sáng lập trẻ có MVP và kế hoạch thương mại hóa',
    description:
      'Ươm tạo các sản phẩm SaaS/EdTech có vòng lặp tăng trưởng rõ ràng, sẵn sàng gọi vốn hạt giống và tiếp cận khách hàng B2B đầu tiên.',
    url: 'https://hustly.space/competitions/campus-startup-launchpad-2027',
  },
  {
    id: 'comp-growth-marketing-arena-2027',
    name: 'GenZ Growth & Community Marketing Arena 2027',
    organizer: 'Digital Youth Marketing Network',
    category: 'Marketing',
    timeline: 'Q1 2027 (Tháng 03 – 04/2027)',
    targetAudience: 'Sinh viên Marketing, Growth & Community Builders',
    description:
      'Thiết kế chiến lược tăng trưởng cộng đồng, viral loop chia sẻ thành tích học thuật và tối ưu tỷ lệ chuyển đổi người dùng trẻ.',
    url: 'https://hustly.space/competitions/growth-marketing-arena-2027',
  },
];

/**
 * 3 clearly differentiated 100% synthetic team submissions for HACK@HUSTLY 2026 demo.
 * Zero real personal user data.
 */
export const DEMO_SUBMISSIONS: Submission[] = [
  {
    id: 'sub-team-a-botquick',
    teamName: 'BotQuick',
    projectName: 'HustlyFAQ ChatBot',
    direction: 'Enhance',
    memberCount: 3,
    prototypeUrl: '',
    repoUrl: 'https://github.com/demo-synthetic/botquick-faq',
    videoDurationSec: 215,
    pageCount: 2,
    hasScreenshotInQ1: false,
    expectedTier: 'compliance-fail',
    tagline: 'Chatbot hỏi đáp thể lệ chung chung — vi phạm nhiều quy chế nộp bài',
    contentText: `FOUNDER MEMO — TEAM BOTQUICK (DỮ LIỆU MÔ PHỎNG)
Dự án: HustlyFAQ ChatBot | Hướng: Enhance | Thành viên: 3 sinh viên (Minh An, Gia Huy, Khánh Linh — tên giả định)

[Lưu ý: Không có link prototype ở dòng 1; nhóm đính kèm slide mô tả giao diện ở trang 2.]

Câu 1: Bạn thấy vấn đề gì trên hustlyspace?
Qua việc đọc trang chủ giới thiệu của hustlyspace, chúng em thấy nền tảng có nhiều cuộc thi sinh viên nên người mới có thể khó tìm thông tin thể lệ. Nhiều sinh viên ngại đọc văn bản dài nên thường hỏi lại trên Facebook. (Nhóm chưa đính kèm ảnh chụp màn hình sản phẩm thật.)

Câu 2: Giải pháp của bạn là gì?
Chúng em làm một khung chat AI nổi ở góc dưới màn hình website giống các chatbot chăm sóc khách hàng trên các trang thương mại điện tử. Người dùng gõ câu hỏi về thời gian nộp bài hoặc cách đăng ký thì chatbot trả lời tự động bằng GPT/Gemini.

Câu 3: AI đóng vai trò gì?
AI nhận câu hỏi dạng văn bản và trả lời dựa trên prompt hệ thống chung. Nếu bỏ AI đi thì vẫn có thể thay bằng mục Câu hỏi thường gặp (FAQ) tĩnh, nhưng có chatbot nhìn sẽ hiện đại hơn.

Câu 4: Tính khả thi và triển khai?
Nhóm dự định thu thập toàn bộ dữ liệu tin nhắn riêng tư và lịch sử nộp bài của tất cả sinh viên trên hustlyspace để huấn luyện lại mô hình LLM riêng (fine-tune) trong 12 tháng, cần cụm GPU thuê ngoài khoảng 2.000 USD/tháng.

Câu 5: Tầm nhìn phát triển?
Sau này nhóm sẽ mở rộng chatbot sang bán khóa học và đặt đồ ăn cho sinh viên, chưa xác định rõ ai sẽ trả tiền cho tính năng hỏi đáp này.
--- Hết trang 1 / Tiếp tục trang 2 với 4 slide wireframe tĩnh không bấm được ---`,
  },
  {
    id: 'sub-team-b-hustlymatch',
    teamName: 'HustlyMatch',
    projectName: 'Smart Team & Competition Finder',
    direction: 'Enhance',
    memberCount: 2,
    prototypeUrl: 'https://hustlymatch-demo.synthetic.app',
    repoUrl: 'https://github.com/demo-synthetic/hustlymatch-finder',
    videoDurationSec: 162,
    pageCount: 1,
    hasScreenshotInQ1: true,
    expectedTier: 'average',
    tagline: 'Bộ lọc ghép đội sinh viên hợp lệ — góc nhìn 1 phía, AI ở mức hỗ trợ',
    contentText: `https://hustlymatch-demo.synthetic.app
FOUNDER MEMO — TEAM HUSTLYMATCH (DỮ LIỆU MÔ PHỎNG)
Dự án: Smart Team & Competition Finder | Hướng: Enhance | Thành viên: 2 sinh viên (Đức Anh, Thảo Vy — tên giả định)

Câu 1: Bạn thấy vấn đề gì trên hustlyspace?
Khi tự đăng ký tài khoản sinh viên trên hustlyspace và trải nghiệm luồng tìm cuộc thi (đính kèm 2 ảnh chụp màn hình trang Danh sách cuộc thi và trang Hồ sơ sinh viên), nhóm nhận thấy sinh viên năm 1–2 mất trung bình 20–30 phút để lọc cuộc thi phù hợp kỹ năng và thường thiếu đồng đội khác chuyên ngành (ví dụ: sinh viên kinh tế khó tìm bạn lập trình). Nhóm phỏng vấn nhanh 12 sinh viên (khảo sát nội bộ giả định), có 8/12 bạn từng bỏ lỡ cuộc thi vì không tìm kịp đội. Tuy nhiên nhóm chưa thử tạo tài khoản vai trò Ban Tổ Chức (BTC) nên chưa đánh giá được quy trình quản lý phía BTC.

Câu 2: Giải pháp của bạn là gì?
HustlyMatch bổ sung thanh tìm kiếm ngữ nghĩa và tính năng "Gợi ý ghép đội 3 kỹ năng bổ trợ" ngay trên trang chi tiết cuộc thi. Sinh viên nhập ngắn gọn thế mạnh của mình, hệ thống đề xuất 3 cuộc thi phù hợp và danh sách bạn cùng chí hướng đang tìm đội.

Câu 3: AI đóng vai trò gì?
AI trích xuất từ khóa kỹ năng từ phần mô tả tự do của sinh viên và chấm điểm độ tương hợp (compatibility score) giữa các hồ sơ mẫu. Trong prototype hiện tại, phần gợi ý ghép đội chạy trên bộ dữ liệu mô phỏng gồm 30 hồ sơ sinh viên giả định.

Câu 4: Tính thực tế & kế hoạch triển khai?
Giải pháp có thể gắn thêm vào trang danh sách cuộc thi của hustlyspace trong 2–3 tháng, tuy nhiên cần xây lại hệ thống tag hồ sơ sinh viên và cơ chế đồng ý chia sẻ thông tin công khai để đảm bảo quyền riêng tư.

Câu 5: Tầm nhìn phát triển?
Giai đoạn 1 giữ chân sinh viên quay lại tìm đội mỗi mùa thi; giai đoạn 2 đề xuất các gói quảng bá cuộc thi có nhắm mục tiêu cho CLB sinh viên. Mô hình doanh thu dự kiến ở mức thăm dò vì ngân sách CLB sinh viên còn hạn chế.`,
  },
  {
    id: 'sub-team-c-hustlylens',
    teamName: 'HustlyLens Studio',
    projectName: 'HustlyLens — Evidence-Anchored Judging & Feedback Engine',
    direction: 'Expand',
    memberCount: 3,
    prototypeUrl: 'https://hustlylens-studio.synthetic.app',
    repoUrl: 'https://github.com/demo-synthetic/hustlylens-studio',
    videoDurationSec: 174,
    pageCount: 1,
    hasScreenshotInQ1: true,
    expectedTier: 'strong',
    tagline: 'AI-native chấm bài neo bằng chứng & sinh Thẻ năng lực — nghiên cứu cả vai Sinh viên & BTC',
    contentText: `https://hustlylens-studio.synthetic.app
FOUNDER MEMO — TEAM HUSTLYLENS STUDIO (DỮ LIỆU MÔ PHỎNG)
Dự án: HustlyLens — Evidence-Anchored Judging & Feedback Engine | Hướng: Expand | Thành viên: 3 sinh viên (Hoàng Nam, Mai Phương, Quốc Bảo — tên giả định)

Câu 1: Điểm nghẽn thực tế trên hustlyspace (kiểm chứng cả 2 vai Sinh viên & BTC)
Nhóm đã trải nghiệm trực tiếp cả tài khoản Sinh viên lẫn tài khoản BTC trên hustlyspace (đính kèm 3 ảnh chụp màn hình: trang nộp bài sinh viên, bảng quản lý bài nộp BTC, và luồng xuất danh sách chấm). Phát hiện cốt lõi: hustlyspace đã giải tốt khâu đăng tin và nhận bài, nhưng ngay sau deadline nộp bài, toàn bộ quy trình bị "đứt gãy khỏi nền tảng" sang Google Sheets và file PDF rời rạc. Phỏng vấn mô phỏng 6 trưởng BTC CLB đại học và 18 sinh viên tham gia thi: (1) BTC tốn trung bình 4–6 giờ chỉ để lọc bài sai quy chế (quá trang, thiếu link, thiếu ảnh) cho mỗi 100 đội; (2) 89% sinh viên bị loại ở vòng sơ loại không nhận được bất kỳ nhận xét nào nên rời bỏ nền tảng sau 1 lần thi.

Câu 2: Giải pháp AI-native & Human-in-the-loop
HustlyLens mở rộng hustlyspace thành hạ tầng chấm thi khép kín gồm 4 bước: (1) BTC tải lên PDF đề bài → AI trích xuất tự động bảng Rubric và quy chế bắt buộc; (2) Cổng Compliance Gate tự động phát hiện lỗi quy chế kèm trích dẫn lý do để BTC duyệt nhanh; (3) Judging Copilot trích xuất nguyên văn câu bằng chứng từ bài nộp ứng với từng tiêu chí rubric — giám khảo vẫn tự quyết định điểm 1–5; (4) Tự động sinh "Thẻ phản hồi năng lực xác thực" (xuất ảnh PNG chia sẻ LinkedIn/Facebook) kèm gợi ý 2 cuộc thi kế tiếp trên hustlyspace.

Câu 3: Tại sao bỏ AI đi thì ý tưởng không còn?
Bài nộp của sinh viên là văn bản phi cấu trúc và file PDF đa dạng định dạng. Nếu không có AI đa phương thức đọc PDF đề bài, đối chiếu quy chế theo ngữ nghĩa và neo trích dẫn nguyên văn theo từng tiêu chí rubric trong vài giây, BTC phải đọc thủ công hàng trăm trang và không thể viết phản hồi cá nhân hóa cho 100% đội thi.

Câu 4: Tính thực tế, chi phí & lộ trình 6 tuần
Tích hợp trực tiếp dạng module API bổ trợ vào luồng quản lý cuộc thi của hustlyspace bằng dữ liệu bài nộp sẵn có trên hệ thống (không cần dữ liệu ngoài). Với Gemini 2.5 Flash, chi phí xử lý ước tính dưới 150 VNĐ/bài nộp (chưa tới 15.000 VNĐ cho cuộc thi 100 đội). Lộ trình ship MVP vào production trong 6 tuần: Tuần 1–2 (PDF Rubric + Compliance Gate), Tuần 3–4 (Judging Copilot), Tuần 5–6 (Feedback Card + thử nghiệm 2 CLB đối tác).

Câu 5: Tầm nhìn tăng trưởng & doanh thu bền vững
Vòng lặp tăng trưởng tự nhiên: Sinh viên chia sẻ Thẻ năng lực có logo hustlyspace lên LinkedIn/Facebook → kéo thêm sinh viên và nhà tài trợ mới → nhiều BTC dùng hustlyspace hơn. Mô hình doanh thu B2B rõ ràng: miễn phí cho CLB sinh viên nhỏ (<50 đội), thu phí SaaS 2–5 triệu VNĐ/mùa thi đối với doanh nghiệp tổ chức cuộc thi tuyển dụng (Case Competition / Hackathon), và sau 6 tháng mở lớp "Verified Talent Pool" kết nối sinh viên có điểm xác thực cao với nhà tuyển dụng.`,
  },
];

/**
 * Synthetic anonymized talent profiles for Module 5 (Six-Month Vision — Verified Talent Pool).
 */
export const SIX_MONTH_TALENT_POOL_MOCK: TalentPoolProfile[] = [
  {
    id: 'talent-01',
    alias: 'Candidate #HL-204',
    universityTag: 'HUST — Computer Science (Mock)',
    roleFocus: 'AI Product Engineer',
    verifiedCompetitionsCount: 3,
    averageScore100: 91.5,
    topBadges: ['AI-Native Builder', 'Strong Product Discovery', 'Verified Shipper'],
    highlightStrength:
      'Chứng minh năng lực kiểm chứng đa vai trò và xây dựng pipeline AI có kiểm soát chi phí thực tế.',
    availability: 'Sẵn sàng thực tập Q2 2027',
  },
  {
    id: 'talent-02',
    alias: 'Candidate #HL-318',
    universityTag: 'FTU — Business Analytics (Mock)',
    roleFocus: 'Product Strategist / Growth PM',
    verifiedCompetitionsCount: 4,
    averageScore100: 88.0,
    topBadges: ['B2B Monetization', 'User Insight Pro', 'Top 5% Case Solver'],
    highlightStrength:
      'Thiết kế vòng lặp tăng trưởng sản phẩm và định giá SaaS dựa trên phỏng vấn định lượng.',
    availability: 'Sẵn sàng Full-time Fresher 2027',
  },
  {
    id: 'talent-03',
    alias: 'Candidate #HL-509',
    universityTag: 'UET-VNU — Software Engineering (Mock)',
    roleFocus: 'Full-Stack & UX Systems',
    verifiedCompetitionsCount: 2,
    averageScore100: 84.5,
    topBadges: ['Interactive Prototype', 'Clean Architecture', 'Human-in-the-Loop UX'],
    highlightStrength:
      'Xây dựng prototype tương tác end-to-end nhanh, trực quan và dễ tích hợp vào hệ thống sẵn có.',
    availability: 'Tìm kiếm cơ hội Hackathon & Internship',
  },
];
