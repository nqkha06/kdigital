import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";

import { CONTENT_TAGS } from "@/server/content/queries";
import { logger } from "@/server/logger";

/**
 * Xoá toàn bộ cache nội dung công khai. Gọi bởi docker-entrypoint sau khi container khởi động
 * (trang được prerender lúc build không có DB), hoặc thủ công khi cần.
 *   curl -X POST -H "Authorization: Bearer $REVALIDATE_SECRET" https://kdigital.vn/api/internal/revalidate
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!secret || secret.length < 16 || !safeEqual(token, secret)) {
    return Response.json({ ok: false }, { status: 401 });
  }

  for (const tag of CONTENT_TAGS) revalidateTag(tag, { expire: 0 });
  logger.info("cache.revalidated_all", { tags: CONTENT_TAGS });
  return Response.json({ ok: true, tags: CONTENT_TAGS });
}

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}
