"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/server/db";
import { auditContent, authorizeAction, formObject, galleryField, invalid, isDenied, refreshContent, uniqueError, zf, type CrudState } from "../content/server";

const schema = z.object({
  id: z.string().optional(),
  name: zf.text(160, "Tên dự án"),
  slug: zf.slug,
  client: zf.text(160, "Khách hàng"),
  summary: zf.text(400, "Tóm tắt"),
  services: zf.lines(10, 80),
  coverUrl: zf.url,
  liveUrl: zf.url,
  year: zf.int(2000, 2100),
  requirements: zf.text(5000, "Yêu cầu"),
  solution: zf.text(5000, "Giải pháp"),
  results: zf.lines(12, 200),
  tech: zf.lines(15, 60),
  images: galleryField,
  seoTitle: zf.optionalText(120),
  seoDescription: zf.optionalText(300),
  sortOrder: zf.int(0, 999),
  isPublished: zf.checkbox,
});

export async function saveProject(_prev: CrudState, formData: FormData): Promise<CrudState> {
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
      oldSlug = (await db.project.findUnique({ where: { id }, select: { slug: true } }))?.slug;
      if (!oldSlug) return { ok: false, message: "Không tìm thấy dự án." };
      await db.$transaction([
        db.project.update({ where: { id }, data }),
        db.projectImage.deleteMany({ where: { projectId: id } }),
        db.projectImage.createMany({ data: imageRows.map((r) => ({ ...r, projectId: id })) }),
      ]);
    } else {
      savedId = (await db.project.create({ data: { ...data, images: { create: imageRows } }, select: { id: true } })).id;
    }
  } catch (error) {
    return uniqueError(error, "slug", "Slug này đã được dùng.") ?? { ok: false, message: "Không lưu được. Vui lòng thử lại." };
  }

  await auditContent(user, id ? "updated" : "created", "Project", savedId!, { slug: data.slug });
  refreshContent("projects", `project:${data.slug}`, ...(oldSlug && oldSlug !== data.slug ? [`project:${oldSlug}` as const] : []));
  if (!id) redirect(`/admin/projects/${savedId}`);
  return { ok: true, message: "Đã lưu dự án." };
}

export async function deleteProject(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const id = String(formData.get("id") ?? "");
  const row = await db.project.delete({ where: { id } }).catch(() => null);
  if (!row) return { ok: false, message: "Không tìm thấy dự án." };
  await auditContent(user, "deleted", "Project", id, { slug: row.slug, name: row.name });
  refreshContent("projects", `project:${row.slug}`);
  redirect("/admin/projects");
}
