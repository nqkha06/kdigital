import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

/**
 * Prisma client dùng chung (singleton) — tránh tạo nhiều kết nối khi hot reload ở môi trường dev.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  // Khi build Docker không có DB (KD_BUILD_SKIP_DB=1) dùng chuỗi giả — pool chỉ kết nối khi có truy vấn thật.
  const connectionString =
    process.env.DATABASE_URL ?? (process.env.KD_BUILD_SKIP_DB === "1" ? "postgresql://build:build@127.0.0.1:1/build" : undefined);
  if (!connectionString) {
    throw new Error("Thiếu biến môi trường DATABASE_URL.");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
