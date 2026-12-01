import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  FileClock,
  FolderKanban,
  FolderTree,
  HelpCircle,
  Gauge,
  Globe,
  Image as ImageIcon,
  Inbox,
  LayoutTemplate,
  Layers,
  ListTree,
  Puzzle,
  Radio,
  Settings,
  Sparkles,
  Tags,
  Wallet,
  Users,
} from "lucide-react";

import type { Permission } from "@/server/auth/permissions";

export interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  permission: Permission;
  /** false = module chưa triển khai, hiển thị nhưng chưa bấm được. */
  ready: boolean;
}

export const adminNavGroups: { title: string; items: AdminNavItem[] }[] = [
  {
    title: "Khách hàng",
    items: [
      { label: "Tổng quan", href: "/admin", icon: Gauge, permission: "dashboard.view", ready: true },
      { label: "Leads / Báo giá", href: "/admin/leads", icon: Inbox, permission: "leads.view", ready: true },
      { label: "Traffic Inquiries", href: "/admin/traffic", icon: Radio, permission: "traffic.view", ready: true },
    ],
  },
  {
    title: "Nội dung",
    items: [
      { label: "Dịch vụ", href: "/admin/services", icon: Layers, permission: "content.manage", ready: true },
      { label: "Website mẫu", href: "/admin/templates", icon: LayoutTemplate, permission: "content.manage", ready: true },
      { label: "Danh mục mẫu", href: "/admin/template-categories", icon: FolderTree, permission: "content.manage", ready: true },
      { label: "Dự án", href: "/admin/projects", icon: FolderKanban, permission: "content.manage", ready: true },
      { label: "Bài viết", href: "/admin/blog", icon: BookOpen, permission: "content.manage", ready: true },
      { label: "AI Editorial Studio", href: "/admin/studio", icon: Sparkles, permission: "ai.use", ready: true },
      { label: "Danh mục bài viết", href: "/admin/blog-categories", icon: ListTree, permission: "content.manage", ready: true },
      { label: "Gói giá", href: "/admin/pricing", icon: Tags, permission: "content.manage", ready: true },
      { label: "Tính năng bổ sung", href: "/admin/optional-features", icon: Puzzle, permission: "content.manage", ready: true },
      { label: "Câu hỏi thường gặp", href: "/admin/faq", icon: HelpCircle, permission: "content.manage", ready: true },
      { label: "Thư viện media", href: "/admin/media", icon: ImageIcon, permission: "media.manage", ready: true },
    ],
  },
  {
    title: "Hệ thống",
    items: [
      { label: "SEO", href: "/admin/seo", icon: Globe, permission: "seo.manage", ready: true },
      { label: "Cài đặt website", href: "/admin/settings", icon: Settings, permission: "settings.manage", ready: true },
      { label: "AI: cấu hình & chi phí", href: "/admin/ai-usage", icon: Wallet, permission: "ai.manage", ready: true },
      { label: "Người dùng & phân quyền", href: "/admin/users", icon: Users, permission: "users.manage", ready: true },
      { label: "Nhật ký thao tác", href: "/admin/audit-log", icon: FileClock, permission: "audit.view", ready: true },
    ],
  },
];
