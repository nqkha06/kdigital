import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import { db } from "@/server/db";

/**
 * Cài đặt website lưu trong bảng SiteSetting (key → JSON).
 * Mỗi key có schema + giá trị mặc định; dữ liệu lỗi/thiếu sẽ rơi về mặc định.
 */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .default(null);

const optionalUrl = z
  .string()
  .trim()
  .max(255)
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .default(null)
  .refine((v) => v === null || /^https?:\/\//i.test(v) || v.startsWith("/"), "Đường dẫn phải bắt đầu bằng http(s):// hoặc /");

export const settingSchemas = {
  contact: z.object({
    email: optionalText(254),
    phone: optionalText(30),
    zalo: optionalText(30),
    address: optionalText(255),
    workingHours: optionalText(120),
  }),
  announcement: z.object({
    enabled: z.boolean().default(false),
    message: z.string().trim().max(200).default(""),
    href: optionalUrl,
    linkLabel: optionalText(40),
  }),
  social: z.object({
    facebook: optionalUrl,
    linkedin: optionalUrl,
    github: optionalUrl,
  }),
  seo: z.object({
    siteTitle: z.string().trim().min(2).max(120).default("KDigital — Website chuyên nghiệp. Dấu ấn riêng."),
    defaultDescription: z
      .string()
      .trim()
      .max(300)
      .default("KDigital thiết kế website theo mẫu và theo yêu cầu, phù hợp với thương hiệu và mục tiêu của bạn."),
    ogImageUrl: optionalUrl,
    allowIndexing: z.boolean().default(true),
    googleVerification: optionalText(120),
  }),
};

export type SettingKey = keyof typeof settingSchemas;
export type Settings = { [K in SettingKey]: z.output<(typeof settingSchemas)[K]> };

const defaults = Object.fromEntries(
  Object.entries(settingSchemas).map(([k, schema]) => [k, schema.parse({})]),
) as Settings;

/** Đọc toàn bộ cài đặt (có cache, xoá cache bằng tag "settings"). */
export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");
  if (process.env.KD_BUILD_SKIP_DB === "1") return structuredClone(defaults);

  const rows = await db.siteSetting.findMany();
  const result = structuredClone(defaults);
  for (const row of rows) {
    const key = row.key as SettingKey;
    if (!(key in settingSchemas)) continue;
    const parsed = settingSchemas[key].safeParse(row.value);
    if (parsed.success) (result as Record<string, unknown>)[key] = parsed.data;
  }
  return result;
}

export function settingDefaults() {
  return structuredClone(defaults);
}
