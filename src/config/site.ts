/**
 * Cấu hình cố định của website. Thông tin liên hệ, mạng xã hội, thanh thông báo và SEO mặc định
 * được quản lý trong Admin (bảng SiteSetting) — xem src/server/content/settings.ts.
 */
export const siteConfig = {
  name: "KDigital",
  domain: "kdigital.vn",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://kdigital.vn",
  locale: "vi_VN",
  description:
    "KDigital thiết kế website theo mẫu và theo yêu cầu, phù hợp với thương hiệu và mục tiêu của bạn.",
} as const;

export type SiteConfig = typeof siteConfig;
