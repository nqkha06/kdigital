"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { JSONContent } from "@tiptap/core";

import { db } from "@/server/db";
import { persistPost } from "@/server/content/posts";
import { auditContent, authorizeAction, formObject, invalid, isDenied, refreshContent, zf, type CrudState } from "../content/server";

const docSchema = z
  .string()
  .max(500_000, "Bài viết quá dài.")
  .transform((v, ctx) => {
    try {
      const doc = JSON.parse(v) as JSONContent;
      if (doc?.type !== "doc") throw new Error();
      return doc;
    } catch {
      ctx.addIssue({ code: "custom", message: "Nội dung không hợp lệ." });
      return z.NEVER;
    }
  });

const schema = z.object({
  id: z.string().optional(),
  title: zf.text(200, "Tiêu đề"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug tối thiểu 2 ký tự.")
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang."),
  excerpt: zf.text(400, "Tóm tắt"),
  categoryId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null)),
  content: docSchema,
  coverUrl: zf.url,
  coverAlt: zf.optionalText(200),
  canonicalUrl: zf.url,
  status: z.enum(["DRAFT", "PUBLISHED"]),
  publishedAt: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(`${v}T08:00:00+07:00`) : null))
    .refine((d) => d === null || !Number.isNaN(d.getTime()), "Ngày không hợp lệ."),
  seoTitle: zf.optionalText(120),
  seoDescription: zf.optionalText(300),
});

export async function savePost(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const parsed = schema.safeParse(formObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, publishedAt, ...rest } = parsed.data;

  const saved = await persistPost(user, { id, publishedAt, ...rest }).catch(() => null);
  if (!saved) return { ok: false, message: "Không lưu được. Vui lòng thử lại." };
  if (!saved.ok) return { ok: false, message: saved.message, ...(saved.field ? { fieldErrors: { [saved.field]: [saved.message] } } : {}) };
  const savedId = saved.id;
  const oldSlug = saved.oldSlug;

  await auditContent(user, id ? "updated" : "created", "BlogPost", savedId, { slug: rest.slug, status: rest.status });
  refreshContent("blog", `post:${rest.slug}`, ...(oldSlug && oldSlug !== rest.slug ? [`post:${oldSlug}` as const] : []));
  if (!id) redirect(`/admin/blog/${savedId}`);
  return { ok: true, message: rest.status === "PUBLISHED" ? "Đã lưu và xuất bản." : "Đã lưu bản nháp." };
}

export async function deletePost(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const id = String(formData.get("id") ?? "");
  const row = await db.blogPost.delete({ where: { id } }).catch(() => null);
  if (!row) return { ok: false, message: "Không tìm thấy bài viết." };
  await auditContent(user, "deleted", "BlogPost", id, { slug: row.slug, title: row.title });
  refreshContent("blog", `post:${row.slug}`);
  redirect("/admin/blog");
}
