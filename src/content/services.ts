import type { LucideIcon } from "lucide-react";
import type { Tone } from "@/lib/tones";
import { Code2, LayoutTemplate, MousePointerClick, ShoppingBag, Wrench } from "lucide-react";

export type ServiceSlug =
  | "website-design"
  | "web-development"
  | "landing-page"
  | "ecommerce"
  | "maintenance";

export interface ServiceSummary {
  slug: ServiceSlug;
  name: string;
  /** Một câu ngắn dùng trong menu. */
  short: string;
  /** Mô tả dùng ở trang chủ và trang danh sách dịch vụ. */
  description: string;
  /** Những gì khách hàng nhận được — dạng gạch đầu dòng ngắn. */
  deliverables: string[];
  icon: LucideIcon;
  /** Màu nhận diện của dịch vụ trên giao diện. */
  tone: Tone;
}

/**
 * Dữ liệu dịch vụ khởi tạo. Phase 3 chuyển sang bảng Service (seed từ file này).
 */
export const services: ServiceSummary[] = [
  {
    slug: "website-design",
    name: "Thiết kế website doanh nghiệp",
    short: "Website giới thiệu, thương hiệu, dịch vụ",
    description:
      "Website giới thiệu công ty và dịch vụ, có hệ thống trang rõ ràng, nội dung dễ quản trị và nền tảng SEO kỹ thuật ngay từ đầu.",
    deliverables: ["Thiết kế giao diện riêng", "Trang quản trị nội dung", "SEO kỹ thuật cơ bản"],
    icon: LayoutTemplate,
    tone: "blue",
  },
  {
    slug: "landing-page",
    name: "Landing page",
    short: "Trang đích cho chiến dịch, sản phẩm",
    description:
      "Trang đích tập trung vào một mục tiêu: thu lead, bán một sản phẩm hoặc ra mắt sự kiện. Tải nhanh, đo lường được từng nút bấm.",
    deliverables: ["Bố cục theo phễu chuyển đổi", "Form thu lead", "Gắn công cụ đo lường"],
    icon: MousePointerClick,
    tone: "coral",
  },
  {
    slug: "ecommerce",
    name: "Website bán hàng",
    short: "Sản phẩm, giỏ hàng, đơn hàng",
    description:
      "Cửa hàng trực tuyến với danh mục sản phẩm, giỏ hàng, quản lý đơn và tồn kho, kết nối cổng thanh toán và đơn vị vận chuyển phổ biến.",
    deliverables: ["Quản lý sản phẩm & đơn hàng", "Thanh toán trực tuyến", "Báo cáo bán hàng"],
    icon: ShoppingBag,
    tone: "amber",
  },
  {
    slug: "web-development",
    name: "Ứng dụng web & phần mềm theo yêu cầu",
    short: "Hệ thống quản trị, cổng khách hàng, công cụ nội bộ",
    description:
      "Phân tích nghiệp vụ và xây dựng ứng dụng web riêng: hệ thống quản trị, cổng thông tin khách hàng, quy trình nội bộ, tích hợp API.",
    deliverables: ["Phân tích & đặc tả nghiệp vụ", "Phân quyền người dùng", "Tích hợp hệ thống sẵn có"],
    icon: Code2,
    tone: "violet",
  },
  {
    slug: "maintenance",
    name: "Bảo trì & nâng cấp website",
    short: "Cập nhật, sao lưu, tối ưu tốc độ",
    description:
      "Tiếp nhận website đang chạy: cập nhật bảo mật, sao lưu định kỳ, sửa lỗi, tối ưu tốc độ và bổ sung tính năng khi cần.",
    deliverables: ["Kiểm tra & sao lưu định kỳ", "Vá lỗi bảo mật", "Tối ưu Core Web Vitals"],
    icon: Wrench,
    tone: "teal",
  },
];

export function getServiceHref(slug: ServiceSlug) {
  return `/services/${slug}` as const;
}
