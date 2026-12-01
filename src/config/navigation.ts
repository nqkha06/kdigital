import type { Tone } from "@/lib/tones";

export interface NavLink {
  label: string;
  href: string;
  description?: string;
}

/** Mục dịch vụ trong menu (dữ liệu từ DB, truyền từ server xuống). */
export interface ServiceNavItem extends NavLink {
  icon: string;
  tone: Tone;
}

export interface NavGroup {
  label: string;
  /** Trang tổng quan của nhóm (hiển thị trong mega menu). */
  href: string;
  items: NavLink[];
}

export type NavEntry = NavLink | NavGroup;

export function isNavGroup(entry: NavEntry): entry is NavGroup {
  return "items" in entry;
}

export function toServiceNavItems(services: { slug: string; name: string; short: string; icon: string; tone: Tone }[]): ServiceNavItem[] {
  return services.map((s) => ({ label: s.name, href: `/services/${s.slug}`, description: s.short, icon: s.icon, tone: s.tone }));
}

export function buildMainNav(serviceItems: NavLink[]): NavEntry[] {
  return [
    { label: "Website mẫu", href: "/templates" },
    { label: "Dịch vụ", href: "/services", items: serviceItems },
    { label: "Dự án", href: "/projects" },
    { label: "Bảng giá", href: "/pricing" },
    { label: "Blog", href: "/blog" },
    { label: "Liên hệ", href: "/contact" },
  ];
}

export function buildFooterNav(serviceItems: NavLink[]): { title: string; links: NavLink[] }[] {
  return [
    {
      title: "Dịch vụ",
      links: [...serviceItems.map(({ label, href }) => ({ label, href })), { label: "Traffic User", href: "/traffic" }],
    },
    {
      title: "Khám phá",
      links: [
        { label: "Website mẫu", href: "/templates" },
        { label: "Dự án", href: "/projects" },
        { label: "Bảng giá", href: "/pricing" },
        { label: "Blog", href: "/blog" },
        { label: "Công cụ miễn phí", href: "/tools" },
      ],
    },
    {
      title: "KDigital",
      links: [
        { label: "Nhận báo giá", href: "/quote" },
        { label: "Liên hệ", href: "/contact" },
        { label: "Chính sách bảo mật", href: "/privacy" },
        { label: "Điều khoản sử dụng", href: "/terms" },
      ],
    },
  ];
}
