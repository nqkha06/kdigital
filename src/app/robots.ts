import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { getSettings } from "@/server/content/settings";

/** Tắt "Cho phép lập chỉ mục" trong Admin › SEO → chặn toàn bộ (dùng khi chạy thử). */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const { seo } = await getSettings();
  if (!seo.allowIndexing) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/quote?"] }],
    sitemap: new URL("/sitemap.xml", siteConfig.url).toString(),
    host: siteConfig.url,
  };
}
