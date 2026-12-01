/**
 * Website mẫu do KDigital tự thiết kế để khách tham khảo bố cục.
 * Đây KHÔNG phải dự án khách hàng. Phase 3 chuyển sang bảng Template/TemplateCategory.
 * Ảnh preview hiện được vẽ bằng component <TemplatePreview>; khi có ảnh chụp thật sẽ thay bằng TemplateImage.
 */
export type TemplateLayout = "editorial" | "storefront" | "booking" | "product";

export interface TemplateSummary {
  slug: string;
  name: string;
  category: string;
  industry: string;
  summary: string;
  layout: TemplateLayout;
  /** Màu nhấn của mẫu, dùng cho preview. */
  accent: string;
  /** null = giá chưa công bố, hiển thị "Báo giá theo yêu cầu". */
  priceFrom: number | null;
  demoUrl: string | null;
  featured: boolean;
  description: string;
  /** Các trang có sẵn trong mẫu. */
  pages: string[];
  features: string[];
}

export const templates: TemplateSummary[] = [
  {
    slug: "phong-kham-nha-khoa",
    name: "Phòng khám nha khoa",
    category: "Website dịch vụ",
    industry: "Y tế & sức khoẻ",
    summary: "Bảng giá dịch vụ, đội ngũ bác sĩ, đặt lịch hẹn theo khung giờ.",
    layout: "booking",
    accent: "#2D7FD3",
    priceFrom: null,
    demoUrl: null,
    featured: true,
    description:
      "Mẫu cho phòng khám nha khoa và cơ sở y tế tư nhân. Khách hàng xem bảng giá dịch vụ, đội ngũ bác sĩ và đặt lịch theo khung giờ trống; phòng khám nhận thông báo và xác nhận lịch qua email.",
    pages: ["Trang chủ", "Dịch vụ & bảng giá", "Đội ngũ bác sĩ", "Đặt lịch hẹn", "Kiến thức nha khoa", "Liên hệ"],
    features: ["Đặt lịch theo khung giờ", "Bảng giá dịch vụ quản trị được", "Hồ sơ bác sĩ", "Bài viết chuẩn SEO"],
  },
  {
    slug: "ra-mat-ung-dung",
    name: "Ra mắt ứng dụng",
    category: "Landing page",
    industry: "Công nghệ & SaaS",
    summary: "Một trang duy nhất: giới thiệu tính năng, bảng giá, đăng ký dùng thử.",
    layout: "product",
    accent: "#6B4DE6",
    priceFrom: null,
    demoUrl: null,
    featured: true,
    description:
      "Landing page một trang cho sản phẩm phần mềm: giới thiệu vấn đề, tính năng chính, bảng giá theo gói và form đăng ký dùng thử. Phù hợp chạy quảng cáo và đo lường chuyển đổi.",
    pages: ["Landing page một trang", "Trang cảm ơn", "Chính sách"],
    features: ["Bảng giá theo tháng/năm", "Form đăng ký dùng thử", "Gắn sẵn sự kiện chuyển đổi", "Khối câu hỏi thường gặp"],
  },
];

export const featuredTemplates = templates.filter((t) => t.featured);

export const templateCategories = Array.from(new Set(templates.map((t) => t.category)));

export function getTemplate(slug: string) {
  return templates.find((t) => t.slug === slug) ?? null;
}
