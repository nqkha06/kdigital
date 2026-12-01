"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { audit } from "@/server/audit";
import { getCurrentUser } from "@/server/auth";
import { getDummyHash, verifyPassword } from "@/server/auth/password";
import { createSession, destroySession } from "@/server/auth/session";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { rateLimit } from "@/server/rate-limit";
import { getRequestMeta } from "@/server/request-meta";

const loginSchema = z.object({
  email: z.email("Email chưa đúng định dạng.").trim().toLowerCase(),
  password: z.string().min(1, "Vui lòng nhập mật khẩu.").max(200),
  next: z.string().optional(),
});

export type LoginState = { error?: string; email?: string } | undefined;

/** Chỉ cho phép quay lại đường dẫn nội bộ trong /admin (chống open redirect). */
function safeNext(next: string | undefined) {
  if (!next || !next.startsWith("/admin") || next.startsWith("//") || next.startsWith("/admin/login")) return "/admin";
  return next;
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Thông tin đăng nhập không hợp lệ.", email: String(formData.get("email") ?? "") };
  }
  const { email, password, next } = parsed.data;
  const meta = await getRequestMeta();

  const byIp = rateLimit(`login-ip:${meta.ipHash}`, { limit: 10, windowMs: 15 * 60_000 });
  const byEmail = rateLimit(`login-email:${email}`, { limit: 5, windowMs: 15 * 60_000 });
  if (!byIp.ok || !byEmail.ok) {
    return { error: "Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.", email };
  }

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true, isActive: true },
  });
  // Luôn chạy verify (kể cả khi không có user) để thời gian phản hồi như nhau.
  const valid = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()));

  if (!user || !valid || !user.isActive) {
    logger.warn("auth.login_failed", { reason: !user ? "no_user" : !valid ? "bad_password" : "inactive" });
    if (user) await audit({ actorId: user.id, action: "auth.login_failed", entityType: "User", entityId: user.id, ipHash: meta.ipHash });
    return { error: "Email hoặc mật khẩu không đúng.", email };
  }

  await createSession(user.id, meta);
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit({ actorId: user.id, action: "auth.login", entityType: "User", entityId: user.id, ipHash: meta.ipHash });

  redirect(safeNext(next));
}

export async function logout() {
  const user = await getCurrentUser();
  await destroySession();
  if (user) await audit({ actorId: user.id, action: "auth.logout", entityType: "User", entityId: user.id });
  redirect("/admin/login");
}
