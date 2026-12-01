import { randomUUID } from "node:crypto";

import { db } from "@/server/db";

export const hasTestDb = !!process.env.TEST_DATABASE_URL;

/** Xoá dữ liệu các bảng liên quan (chỉ chạy trên database test). */
export async function resetDb() {
  if (!process.env.TEST_DATABASE_URL || !process.env.DATABASE_URL?.includes("test")) throw new Error("Từ chối xoá: không phải database test.");
  await db.$executeRawUnsafe(`TRUNCATE "AiUsage", "AiJob", "EditorialRevision", "EditorialSession", "BlogPost", "BlogCategory", "MediaAsset", "AuditLog", "Session", "User" RESTART IDENTITY CASCADE`);
}

export async function makeUser(role: "ADMIN" | "EDITOR" | "SALES" = "EDITOR") {
  return db.user.create({ data: { email: `${randomUUID()}@test.local`, name: `Test ${role}`, passwordHash: "x", role }, select: { id: true, role: true, name: true } });
}

export const key = () => randomUUID().replace(/-/g, "");
