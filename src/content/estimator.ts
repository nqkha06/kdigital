/**
 * Cấu hình công cụ ước tính chi phí tham khảo (/quote).
 * Số ngày công là ước lượng nội bộ; `price` để null cho tới khi bảng giá được xác nhận.
 * Khi mọi hạng mục được chọn đều có giá, công cụ sẽ hiển thị khoảng giá VND.
 * Phase 3: chuyển cấu hình này vào Admin (PricingPackage / bảng giá hạng mục).
 */

export interface EstimateOption {
  id: string;
  label: string;
  hint: string;
  /** Khoảng ngày công [min, max]. */
  days: [number, number];
  /** Khoảng giá VND [min, max] hoặc null nếu chưa công bố. */
  price: [number, number] | null;
}

export const websiteTypes: EstimateOption[] = [
  { id: "landing", label: "Landing page", hint: "Một trang cho chiến dịch hoặc sản phẩm", days: [6, 10], price: null },
  { id: "business", label: "Website doanh nghiệp", hint: "5–15 trang giới thiệu, tin tức", days: [15, 25], price: null },
  { id: "ecommerce", label: "Website bán hàng", hint: "Sản phẩm, giỏ hàng, đơn hàng", days: [30, 50], price: null },
  { id: "webapp", label: "Ứng dụng web / phần mềm", hint: "Nghiệp vụ riêng, nhiều vai trò", days: [40, 80], price: null },
];

export const featureOptions: EstimateOption[] = [
  { id: "multilingual", label: "Đa ngôn ngữ", hint: "Tiếng Việt + 1 ngôn ngữ", days: [3, 5], price: null },
  { id: "blog", label: "Tin tức / blog", hint: "Danh mục, bài viết, SEO", days: [2, 3], price: null },
  { id: "booking", label: "Đặt lịch hẹn", hint: "Khung giờ, xác nhận qua email", days: [5, 8], price: null },
  { id: "payment", label: "Thanh toán trực tuyến", hint: "Cổng thanh toán nội địa", days: [5, 8], price: null },
  { id: "members", label: "Tài khoản thành viên", hint: "Đăng ký, đăng nhập, hồ sơ", days: [5, 10], price: null },
  { id: "integration", label: "Kết nối hệ thống khác", hint: "CRM, ERP, API bên thứ ba", days: [5, 10], price: null },
  { id: "reports", label: "Báo cáo quản trị", hint: "Thống kê, xuất Excel", days: [4, 8], price: null },
  { id: "content", label: "Biên tập nội dung", hint: "Viết lại nội dung các trang chính", days: [3, 6], price: null },
];

export const timelineOptions = [
  { id: "flexible", label: "Linh hoạt", hint: "Không gấp, ưu tiên chất lượng", factor: 1.15 },
  { id: "standard", label: "1–2 tháng", hint: "Tiến độ thông thường", factor: 1 },
  { id: "urgent", label: "Gấp, dưới 1 tháng", hint: "Có thể phát sinh chi phí tăng ca", factor: 0.8 },
] as const;

export const budgetOptions = [
  { id: "lt10", label: "Dưới 10 triệu" },
  { id: "10-30", label: "10 – 30 triệu" },
  { id: "30-80", label: "30 – 80 triệu" },
  { id: "gt80", label: "Trên 80 triệu" },
  { id: "unknown", label: "Chưa xác định" },
] as const;

export type TimelineId = (typeof timelineOptions)[number]["id"];

export interface EstimateResult {
  /** Tổng thời gian dự kiến (tuần), đã làm tròn. */
  weeks: [number, number];
  items: { label: string; days: [number, number] }[];
  /** null khi có hạng mục chưa công bố giá. */
  price: [number, number] | null;
}

/** Tính ước tính từ lựa chọn. Hàm thuần — dùng được cả client (hiển thị) và server (lưu kèm yêu cầu). */
export function calculateEstimate(input: {
  websiteType: string | undefined;
  features: string[];
  timeline: string | undefined;
}): EstimateResult | null {
  const base = websiteTypes.find((t) => t.id === input.websiteType);
  if (!base) return null;

  const extras = featureOptions.filter((f) => input.features.includes(f.id));
  const selected = [base, ...extras];
  const factor = timelineOptions.find((t) => t.id === input.timeline)?.factor ?? 1;

  const minDays = selected.reduce((sum, o) => sum + o.days[0], 0);
  const maxDays = selected.reduce((sum, o) => sum + o.days[1], 0);
  // 5 ngày làm việc / tuần; tiến độ gấp rút ngắn lịch, linh hoạt kéo dài lịch.
  const weeks: [number, number] = [
    Math.max(1, Math.round((minDays * factor) / 5)),
    Math.max(1, Math.ceil((maxDays * factor) / 5)),
  ];

  const allPriced = selected.every((o) => o.price !== null);
  const price: [number, number] | null = allPriced
    ? [
        selected.reduce((sum, o) => sum + (o.price as [number, number])[0], 0),
        selected.reduce((sum, o) => sum + (o.price as [number, number])[1], 0),
      ]
    : null;

  return { weeks, items: selected.map((o) => ({ label: o.label, days: o.days })), price };
}
