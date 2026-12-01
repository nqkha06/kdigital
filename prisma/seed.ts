/**
 * Seed dữ liệu ban đầu:
 * 1. Tài khoản quản trị đầu tiên (ADMIN_EMAIL / ADMIN_PASSWORD).
 * 2. Nội dung khởi tạo từ src/content/*.ts — CHỈ khi bảng tương ứng còn trống,
 *    nên chạy lại không ghi đè chỉnh sửa trong Admin.
 * Chạy: npm run db:seed
 */
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password-hash";
import { seedContent } from "./seed-content";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  await seedAdmin();
  await seedContent(db);
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Quản trị viên";

  if (!email || !password) {
    console.log("Bỏ qua tạo admin: chưa đặt ADMIN_EMAIL và ADMIN_PASSWORD.");
    return;
  }
  if (password.length < 10) throw new Error("ADMIN_PASSWORD cần tối thiểu 10 ký tự.");

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Tài khoản ${email} đã tồn tại — không thay đổi.`);
    return;
  }

  await db.user.create({
    data: { email, name, role: "ADMIN", passwordHash: await hashPassword(password) },
  });
  console.log(`Đã tạo tài khoản quản trị ${email}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
