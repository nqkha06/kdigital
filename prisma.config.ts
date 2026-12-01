import "dotenv/config";
import { defineConfig } from "prisma/config";

// DATABASE_URL chỉ bắt buộc với lệnh cần kết nối DB (migrate, db seed, studio).
// `prisma generate` (chạy trong postinstall) không cần, nên `npm ci` chạy được cả khi chưa có .env.
const url = process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  ...(url ? { datasource: { url } } : {}),
});
