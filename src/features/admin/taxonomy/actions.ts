"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/server/db";
import { templateSearchText } from "@/lib/search-text";
import { auditContent, authorizeAction, formObject, invalid, isDenied, refreshContent, uniqueError, zf, type CrudState } from "../content/server";

/* ----------------------------------------------------- Danh mục website mẫu */

const templateCategorySchema = z.object({
  id: z.string().optional(),
  name: zf.text(80, "Tên danh mục"),
  slug: zf.slug,
  sortOrder: zf.int(0, 999),
});

export async function saveTemplateCategory(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const parsed = templateCategorySchema.safeParse(formObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...data } = parsed.data;
  try {
    const row = id ? await db.templateCategory.update({ where: { id }, data }) : await db.templateCategory.create({ data });
    await auditContent(user, id ? "updated" : "created", "TemplateCategory", row.id, { slug: data.slug });
    if (id) {
      // Tên danh mục là một phần của chữ tìm kiếm của mẫu.
      const templates = await db.template.findMany({ where: { categoryId: id }, select: { id: true, name: true, industry: true, summary: true, code: true } });
      for (const t of templates) await db.template.update({ where: { id: t.id }, data: { searchText: templateSearchText({ ...t, categoryName: row.name }) } });
    }
  } catch (error) {
    return uniqueError(error, "slug", "Slug này đã được dùng.") ?? { ok: false, message: "Không lưu được. Vui lòng thử lại." };
  }
  refreshContent("templates");
  revalidatePath("/admin/template-categories");
  return { ok: true, message: "Đã lưu danh mục." };
}

export async function deleteTemplateCategory(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const id = String(formData.get("id") ?? "");
  const count = await db.template.count({ where: { categoryId: id } });
  if (count > 0) return { ok: false, message: `Danh mục đang có ${count} website mẫu. Chuyển các mẫu sang danh mục khác trước khi xoá.` };
  const row = await db.templateCategory.delete({ where: { id } }).catch(() => null);
  if (!row) return { ok: false, message: "Không tìm thấy danh mục." };
  await auditContent(user, "deleted", "TemplateCategory", id, { slug: row.slug });
  refreshContent("templates");
  revalidatePath("/admin/template-categories");
  return { ok: true };
}

/* ------------------------------------------------------- Danh mục bài viết */

const blogCategorySchema = z.object({
  id: z.string().optional(),
  name: zf.text(80, "Tên danh mục"),
  slug: zf.slug,
  description: zf.text(300, "Mô tả"),
  tone: z.enum(["blue", "teal", "amber", "violet", "coral"]),
  sortOrder: zf.int(0, 999),
});

export async function saveBlogCategory(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const parsed = blogCategorySchema.safeParse(formObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...data } = parsed.data;
  try {
    const row = id ? await db.blogCategory.update({ where: { id }, data }) : await db.blogCategory.create({ data });
    await auditContent(user, id ? "updated" : "created", "BlogCategory", row.id, { slug: data.slug });
  } catch (error) {
    return uniqueError(error, "slug", "Slug này đã được dùng.") ?? { ok: false, message: "Không lưu được. Vui lòng thử lại." };
  }
  refreshContent("blog");
  revalidatePath("/admin/blog-categories");
  return { ok: true, message: "Đã lưu danh mục." };
}

export async function deleteBlogCategory(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const id = String(formData.get("id") ?? "");
  // Bài viết thuộc danh mục sẽ chuyển về "không có danh mục" (onDelete: SetNull).
  const row = await db.blogCategory.delete({ where: { id } }).catch(() => null);
  if (!row) return { ok: false, message: "Không tìm thấy danh mục." };
  await auditContent(user, "deleted", "BlogCategory", id, { slug: row.slug });
  refreshContent("blog");
  revalidatePath("/admin/blog-categories");
  return { ok: true };
}
