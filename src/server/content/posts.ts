import "server-only";

import type { JSONContent } from "@tiptap/core";

import { db } from "@/server/db";
import { readingMinutesOf, renderPostHtml } from "./render-html";

/**
 * Lưu bài viết Blog — dùng chung cho form Blog và AI Editorial Studio, để mọi đường ghi bài
 * đều qua cùng một bước kiểm tra (render HTML an toàn, chặn xuất bản bài rỗng, slug duy nhất).
 * Ghi audit và làm mới cache do Server Action gọi hàm này đảm nhận.
 */
export interface PostInput {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  categoryId: string | null;
  content: JSONContent;
  coverUrl: string | null;
  coverAlt: string | null;
  canonicalUrl: string | null;
  status: "DRAFT" | "PUBLISHED";
  publishedAt: Date | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

export type PersistResult =
  | { ok: true; id: string; slug: string; oldSlug?: string; updatedAt: Date; created: boolean }
  | { ok: false; message: string; field?: string; conflict?: boolean };

export async function persistPost(user: { id: string }, input: PostInput, opts: { expectedUpdatedAt?: Date | null } = {}): Promise<PersistResult> {
  let contentHtml: string;
  try {
    // Node/mark không nằm trong bộ extension cho phép sẽ làm generateHTML báo lỗi → từ chối.
    contentHtml = renderPostHtml(input.content);
  } catch {
    return { ok: false, field: "content", message: "Nội dung chứa định dạng không được hỗ trợ. Hãy dán lại dưới dạng văn bản thường." };
  }
  if (!contentHtml.replace(/<[^>]+>/g, "").trim() && input.status === "PUBLISHED") {
    return { ok: false, field: "content", message: "Nhập nội dung trước khi xuất bản." };
  }
  const { id, content, ...rest } = input;
  const data = {
    ...rest,
    content: content as object,
    contentHtml,
    readingMinutes: readingMinutesOf(content),
    // Xuất bản lần đầu mà chưa chọn ngày → lấy thời điểm hiện tại.
    publishedAt: input.status === "PUBLISHED" ? (input.publishedAt ?? new Date()) : input.publishedAt,
  };

  try {
    if (id) {
      const current = await db.blogPost.findUnique({ where: { id }, select: { slug: true, updatedAt: true } });
      if (!current) return { ok: false, message: "Không tìm thấy bài viết." };
      if (opts.expectedUpdatedAt && current.updatedAt.getTime() !== opts.expectedUpdatedAt.getTime()) {
        return { ok: false, conflict: true, message: "Bài viết đã được sửa ở nơi khác (form Blog hoặc người khác) sau lần đồng bộ trước." };
      }
      const res = await db.blogPost.updateMany({ where: { id, ...(opts.expectedUpdatedAt ? { updatedAt: opts.expectedUpdatedAt } : {}) }, data });
      if (res.count === 0) return { ok: false, conflict: true, message: "Bài viết vừa được sửa ở nơi khác." };
      const after = await db.blogPost.findUniqueOrThrow({ where: { id }, select: { updatedAt: true } });
      return { ok: true, id, slug: input.slug, oldSlug: current.slug, updatedAt: after.updatedAt, created: false };
    }
    const created = await db.blogPost.create({ data: { ...data, authorId: user.id }, select: { id: true, updatedAt: true } });
    return { ok: true, id: created.id, slug: input.slug, updatedAt: created.updatedAt, created: true };
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && (error as { code: string }).code === "P2002") {
      return { ok: false, field: "slug", message: "Slug này đã được dùng." };
    }
    throw error;
  }
}
