import { connection } from "next/server";

import { db } from "@/server/db";
import { logger } from "@/server/logger";

/** Health check cho Dokploy / Docker: kiểm tra app và kết nối database. */
export async function GET() {
  await connection();
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    logger.error("health.db_unreachable", { error });
    return Response.json({ status: "error", database: "unreachable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
