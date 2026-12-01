"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/server/db";
import { settingSchemas, type SettingKey } from "@/server/content/settings";
import { auditContent, authorizeAction, isDenied, refreshContent, type CrudState } from "../content/server";

/** Gom các trường dạng "nhóm.trường" trong FormData thành object theo từng nhóm. */
function collect(formData: FormData, keys: SettingKey[], booleans: string[]) {
  const out: Record<string, Record<string, unknown>> = Object.fromEntries(keys.map((k) => [k, {}]));
  for (const [name, value] of formData.entries()) {
    if (typeof value !== "string") continue;
    const [group, field] = name.split(".");
    if (group && field && group in out) out[group][field] = value;
  }
  for (const b of booleans) {
    const [group, field] = b.split(".");
    if (out[group]) out[group][field] = formData.get(b) === "on";
  }
  return out;
}

async function save(formData: FormData, keys: SettingKey[], booleans: string[], permission: "settings.manage" | "seo.manage"): Promise<CrudState> {
  const user = await authorizeAction(permission);
  if (isDenied(user)) return user.denied;
  const raw = collect(formData, keys, booleans);

  const fieldErrors: Record<string, string[]> = {};
  const values: Partial<Record<SettingKey, unknown>> = {};
  for (const key of keys) {
    const schema = settingSchemas[key] as z.ZodType;
    const parsed = schema.safeParse(raw[key]);
    if (!parsed.success) {
      const flat = z.flattenError(parsed.error).fieldErrors as Record<string, string[] | undefined>;
      for (const [f, msgs] of Object.entries(flat)) if (msgs) fieldErrors[`${key}.${f}`] = msgs;
    } else values[key] = parsed.data;
  }
  if (Object.keys(fieldErrors).length) return { ok: false, message: "Vui lòng kiểm tra lại các trường được đánh dấu.", fieldErrors };

  await db.$transaction(
    keys.map((key) => db.siteSetting.upsert({ where: { key }, create: { key, value: values[key] as object }, update: { value: values[key] as object } })),
  );
  await auditContent(user, "updated", "SiteSetting", keys.join(","));
  refreshContent("settings");
  revalidatePath("/admin/settings");
  revalidatePath("/admin/seo");
  return { ok: true, message: "Đã lưu cài đặt." };
}

export async function saveSiteSettings(_prev: CrudState, formData: FormData) {
  return save(formData, ["contact", "announcement", "social"], ["announcement.enabled"], "settings.manage");
}

export async function saveSeoSettings(_prev: CrudState, formData: FormData) {
  return save(formData, ["seo"], ["seo.allowIndexing"], "seo.manage");
}
