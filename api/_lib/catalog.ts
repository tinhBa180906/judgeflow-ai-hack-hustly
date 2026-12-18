import type { PublicCompetitionItem } from '../../src/types/judgeflow.js';

/**
 * Curated public Vietnamese youth competition catalog inspired by hustlyspace categories.
 * Kept self-contained inside api/_lib/ so Vercel serverless functions never depend on
 * cross-folder runtime imports from src/.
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
