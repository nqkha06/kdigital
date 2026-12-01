"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/server/db";
import { auditContent, authorizeAction, formObject, galleryField, invalid, isDenied, refreshContent, uniqueError, zf, type CrudState } from "../content/server";

const schema = z.object({
  id: z.string().optional(),
  code: zf.optionalText(24),
  name: zf.text(120, "Tên mẫu"),
  slug: zf.slug,
  categoryId: z.string().min(1, "Vui lòng chọn danh mục."),
  industry: zf.text(120, "Ngành"),
  summary: zf.text(300, "Tóm tắt"),
  description: zf.text(3000, "Mô tả"),
  layout: z.enum(["editorial", "storefront", "booking", "product"]),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Màu dạng #RRGGBB."),
  pages: zf.lines(20, 80),
  features: zf.lines(20, 120),
  priceFrom: zf.optionalPrice,
  priceStatus: z.enum(["PROPOSED", "APPROVED"]),
  customizationScope: zf.lines(12, 200),
  deliveryNotes: zf.optionalText(2000),
  sourceProductRef: zf.optionalText(80),
  demoUrl: zf.url,
  featured: zf.checkbox,
  images: galleryField,
  seoTitle: zf.optionalText(120),
  seoDescription: zf.optionalText(300),
  sortOrder: zf.int(0, 999),
  isPublished: zf.checkbox,
});

export async function saveTemplate(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const parsed = schema.safeParse(formObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, images, ...data } = parsed.data;
  const imageRows = images.map((img, i) => ({ url: img.url, alt: img.alt, sortOrder: i }));

  let savedId = id;
  let oldSlug: string | undefined;
  try {
    if (id) {
      oldSlug = (await db.template.findUnique({ where: { id }, select: { slug: true } }))?.slug;
      if (!oldSlug) return { ok: false, message: "Không tìm thấy website mẫu." };
      await db.$transaction([
        db.template.update({ where: { id }, data }),
        db.templateImage.deleteMany({ where: { templateId: id } }),
        db.templateImage.createMany({ data: imageRows.map((r) => ({ ...r, templateId: id })) }),
      ]);
    } else {
      savedId = (await db.template.create({ data: { ...data, images: { create: imageRows } }, select: { id: true } })).id;
    }
  } catch (error) {
    return uniqueError(error, "slug", "Slug này đã được dùng.") ?? { ok: false, message: "Không lưu được. Vui lòng thử lại." };
  }

  await auditContent(user, id ? "updated" : "created", "Template", savedId!, { slug: data.slug });
  refreshContent("templates", `template:${data.slug}`, ...(oldSlug && oldSlug !== data.slug ? [`template:${oldSlug}` as const] : []));
  if (!id) redirect(`/admin/templates/${savedId}`);
  return { ok: true, message: "Đã lưu website mẫu." };
}

export async function deleteTemplate(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const id = String(formData.get("id") ?? "");
  const row = await db.template.delete({ where: { id } }).catch(() => null);
  if (!row) return { ok: false, message: "Không tìm thấy website mẫu." };
  await auditContent(user, "deleted", "Template", id, { slug: row.slug, name: row.name });
  refreshContent("templates", `template:${row.slug}`);
  redirect("/admin/templates");
}
