import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink, Sparkles } from "lucide-react";
import type { JSONContent } from "@tiptap/react";

import { Button } from "@/components/ui/button";
import { can, requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { deletePost } from "@/features/admin/blog/actions";
import { PostForm, type PostFormValues } from "@/features/admin/blog/post-form";
import { DeleteDialog } from "@/features/admin/content/delete-dialog";
import { AdminPageHeader } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Sửa bài viết" };

/** yyyy-mm-dd theo giờ Việt Nam cho input type=date. */
function toDateInput(d: Date | null) {
  if (!d) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export default async function AdminPostEditPage({ params }: PageProps<"/admin/blog/[id]">) {
  const user = await requireUser("content.manage");
  const { id } = await params;
  const isNew = id === "new";
  const [row, categories] = await Promise.all([
    isNew ? null : db.blogPost.findUnique({ where: { id } }),
    db.blogCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);
  if (!isNew && !row) notFound();

  const values: PostFormValues = row
    ? {
        id: row.id,
        title: row.title,
        slug: row.slug,
        excerpt: row.excerpt,
        categoryId: row.categoryId ?? "",
        content: row.content as JSONContent,
        coverUrl: row.coverUrl ?? "",
        coverAlt: row.coverAlt ?? "",
        canonicalUrl: row.canonicalUrl ?? "",
        status: row.status,
        publishedAt: toDateInput(row.publishedAt),
        seoTitle: row.seoTitle ?? "",
        seoDescription: row.seoDescription ?? "",
      }
    : { title: "", slug: "", excerpt: "", categoryId: "", content: null, coverUrl: "", coverAlt: "", canonicalUrl: "", status: "DRAFT", publishedAt: "", seoTitle: "", seoDescription: "" };

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/blog" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-heading">
        <ChevronLeft className="size-4" aria-hidden />
        Danh sách bài viết
      </Link>
      <AdminPageHeader
        title={row ? row.title : "Viết bài mới"}
        actions={
          row && (
            <>
              {can(user.role, "ai.use") && (
                <Button asChild variant="secondary" size="sm">
                  <Link href={`/admin/studio?post=${row.id}`}>
                    <Sparkles aria-hidden />
                    Mở trong AI Studio
                  </Link>
                </Button>
              )}
              {row.status === "PUBLISHED" && (
                <Button asChild variant="secondary" size="sm">
                  <a href={`/blog/${row.slug}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink aria-hidden />
                    Xem trên website
                  </a>
                </Button>
              )}
              <DeleteDialog id={row.id} label={row.title} action={deletePost} />
            </>
          )
        }
      />
      <PostForm values={values} categories={categories} />
    </div>
  );
}
