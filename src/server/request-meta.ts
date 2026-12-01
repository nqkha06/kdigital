import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";

/**
 * Lấy IP (đã băm, không lưu IP gốc) và user agent của request hiện tại.
 * Dùng cho rate limit và chống spam.
 */
export async function getRequestMeta() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || h.get("x-real-ip") || "unknown";
  const salt = process.env.LEAD_IP_SALT ?? "kdigital";
  const ipHash = createHash("sha256").update(`${salt}:${ip}`).digest("hex");
  const userAgent = (h.get("user-agent") ?? "").slice(0, 400) || null;
  return { ipHash, userAgent };
}
