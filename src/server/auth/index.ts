import "server-only";

import { cache } from "react";
import { forbidden, redirect } from "next/navigation";

import { can, type Permission } from "./permissions";
import { readSession } from "./session";

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof readSession>>>["user"] & { sessionId: string };

/** Người dùng hiện tại (dedupe trong một request). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await readSession();
  return session ? { ...session.user, sessionId: session.sessionId } : null;
});

/**
 * Bắt buộc đăng nhập (và có quyền nếu truyền vào). Dùng ở đầu mọi trang admin và Server Action.
 * Chưa đăng nhập → chuyển tới trang đăng nhập; thiếu quyền → 403.
 */
export async function requireUser(permission?: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (permission && !can(user.role, permission)) forbidden();
  return user;
}

export { can } from "./permissions";
