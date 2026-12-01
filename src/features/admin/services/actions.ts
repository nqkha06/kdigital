"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/server/db";
import { serviceIconKeys } from "@/lib/service-icons";
import { auditContent, authorizeAction, formObject, invalid, isDenied, refreshContent, uniqueError, zf, type CrudState } from "../content/server";

const TONES = ["blue", "teal", "amber", "violet", "coral"] as const;

const schema = z.object({
  id: z.string().optional(),
  name: zf.text(120, "Tên dịch vụ"),
  slug: zf.slug,
  short: zf.text(160, "Mô tả ngắn"),
  description: zf.text(2000, "Mô tả"),
  priceFrom: zf.optionalPrice,
  priceStatus: z.enum(["PROPOSED", "APPROVED"]),
  priceNote: zf.optionalText(300),
  deliverables: zf.lines(8, 120),
  icon: z.enum(serviceIconKeys as [string, ...string[]]),
  tone: z.enum(TONES),
  headline: zf.text(200, "Tiêu đề trang"),
  intro: zf.text(3000, "Đoạn giới thiệu"),
  features: zf.pairs(["title", "body"], 12),
  audiences: zf.pairs(["title", "body"], 8),
  tech: zf.lines(15, 60),
  faqs: zf.pairs(["q", "a"], 15),
  seoTitle: zf.optionalText(120),
  seoDescription: zf.optionalText(300),
  sortOrder: zf.int(0, 999),
  isPublished: zf.checkbox,
}).superRefine((value, ctx) => {
  if (value.priceFrom !== null && !value.priceNote) ctx.addIssue({ code: "custom", path: ["priceNote"], message: "Vui lòng ghi phạm vi áp dụng giá khởi điểm." });
});

export async function saveService(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const parsed = schema.safeParse(formObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...data } = parsed.data;

  let savedId = id;
  let oldSlug: string | undefined;
  try {
    if (id) {
      oldSlug = (await db.service.findUnique({ where: { id }, select: { slug: true } }))?.slug;
      if (!oldSlug) return { ok: false, message: "Không tìm thấy dịch vụ." };
      await db.service.update({ where: { id }, data });
    } else {
      savedId = (await db.service.create({ data, select: { id: true } })).id;
    }
  } catch (error) {
    return uniqueError(error, "slug", "Slug này đã được dùng.") ?? { ok: false, message: "Không lưu được. Vui lòng thử lại." };
  }

  await auditContent(user, id ? "updated" : "created", "Service", savedId!, { slug: data.slug });
  refreshContent("services", `service:${data.slug}`, ...(oldSlug && oldSlug !== data.slug ? [`service:${oldSlug}` as const] : []));
  if (!id) redirect(`/admin/services/${savedId}?created=1`);
  return { ok: true, message: "Đã lưu dịch vụ." };
}

export async function deleteService(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const id = String(formData.get("id") ?? "");
  const row = await db.service.findUnique({ where: { id }, select: { slug: true, name: true } });
  if (!row) return { ok: false, message: "Không tìm thấy dịch vụ." };
  await db.service.delete({ where: { id } });
  await auditContent(user, "deleted", "Service", id, { slug: row.slug, name: row.name });
  refreshContent("services", `service:${row.slug}`);
  redirect("/admin/services");
}
