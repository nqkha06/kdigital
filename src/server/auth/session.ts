import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

import { db } from "@/server/db";

export const SESSION_COOKIE = "kd_admin_session";
const SESSION_DAYS = 7;
/** Gia hạn phiên khi còn dưới ngưỡng này (sliding session). */
const RENEW_BEFORE_MS = 3 * 24 * 60 * 60 * 1000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string, meta: { ipHash: string | null; userAgent: string | null }) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt, ipHash: meta.ipHash, userAgent: meta.userAgent },
  });
  await setCookie(token, expiresAt);
}

async function setCookie(token: string, expiresAt: Date) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** Đọc phiên hợp lệ từ cookie. Trả về null nếu không có, hết hạn hoặc tài khoản bị khoá. */
export async function readSession() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true,
      expiresAt: true,
      user: { select: { id: true, email: true, name: true, role: true, isActive: true } },
    },
  });
  if (!session || session.expiresAt.getTime() < Date.now() || !session.user.isActive) return null;

  if (session.expiresAt.getTime() - Date.now() < RENEW_BEFORE_MS) {
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    await db.session.update({ where: { id: session.id }, data: { expiresAt } });
    // Chỉ ghi cookie được trong Server Action / Route Handler; khi render thì bỏ qua.
    try {
      await setCookie(token, expiresAt);
    } catch {}
  }

  return { sessionId: session.id, user: session.user };
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  store.delete(SESSION_COOKIE);
}

/** Đăng xuất mọi thiết bị của một người dùng (khi đổi mật khẩu, khoá tài khoản). */
export async function destroyUserSessions(userId: string, exceptSessionId?: string) {
  await db.session.deleteMany({ where: { userId, ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}) } });
}
