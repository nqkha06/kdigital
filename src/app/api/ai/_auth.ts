import "server-only";

import { NextResponse } from "next/server";

import { can, getCurrentUser } from "@/server/auth";

/** Xác thực cho API của Studio: trả về user hoặc NextResponse lỗi. */
export async function aiUser() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Phiên đăng nhập đã hết hạn." }, { status: 401 });
  if (!can(user.role, "ai.use")) return NextResponse.json({ error: "Bạn không có quyền dùng AI Editorial Studio." }, { status: 403 });
  return user;
}

export const noStore = { "Cache-Control": "no-store" };
