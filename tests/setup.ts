/**
 * Chạy trước mọi test (node --import). Không dùng database thật của môi trường dev:
 * integration test cần TEST_DATABASE_URL trỏ tới một database riêng (xem tests/README.md).
 */
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const envFile = path.join(process.cwd(), ".env.test");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

Object.assign(process.env, {
  NODE_ENV: "test",
  // Chặn mọi đường gọi tới database dev: db.ts đọc DATABASE_URL.
  DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgresql://test:test@127.0.0.1:1/unused",
  ANTHROPIC_API_KEY: "test-anthropic-key",
  OPENAI_API_KEY: "test-openai-key",
  AI_TEXT_PROVIDER: "anthropic",
  AI_WORKER: "off",
  AI_MONTHLY_BUDGET_USD: "100",
  AI_USER_MONTHLY_BUDGET_USD: "50",
  AI_MONTHLY_IMAGE_LIMIT: "10",
  AI_USER_JOBS_PER_HOUR: "200",
  AI_MAX_ACTIVE_JOBS_PER_USER: "20",
  STORAGE_LOCAL_DIR: mkdtempSync(path.join(os.tmpdir(), "kd-test-storage-")),
});
for (const k of ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL"]) delete process.env[k];
