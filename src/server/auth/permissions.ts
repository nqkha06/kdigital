import type { UserRole } from "@/generated/prisma/enums";

/**
 * Quyền theo vai trò. Kiểm tra luôn diễn ra phía server (trang và Server Action).
 * - ADMIN: toàn quyền.
 * - EDITOR: nội dung, media, SEO, AI Editorial Studio.
 * - SALES: leads, Traffic inquiries.
 */
export const PERMISSIONS = [
  "dashboard.view",
  "leads.view",
  "leads.manage",
  "traffic.view",
  "traffic.manage",
  "content.manage",
  "media.manage",
  "ai.use",
  "ai.manage",
  "seo.manage",
  "settings.manage",
  "users.manage",
  "audit.view",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const rolePermissions: Record<UserRole, readonly Permission[]> = {
  ADMIN: PERMISSIONS,
  EDITOR: ["dashboard.view", "content.manage", "media.manage", "seo.manage", "ai.use"],
  SALES: ["dashboard.view", "leads.view", "leads.manage", "traffic.view", "traffic.manage"],
};

export function can(role: UserRole, permission: Permission) {
  return rolePermissions[role].includes(permission);
}

export const roleLabels: Record<UserRole, string> = {
  ADMIN: "Quản trị viên",
  EDITOR: "Biên tập viên",
  SALES: "Kinh doanh",
};

export const roleDescriptions: Record<UserRole, string> = {
  ADMIN: "Toàn quyền, bao gồm quản lý người dùng và cài đặt.",
  EDITOR: "Quản lý nội dung, media, SEO và dùng AI Editorial Studio.",
  SALES: "Xem và chăm sóc yêu cầu báo giá, liên hệ, Traffic.",
};
