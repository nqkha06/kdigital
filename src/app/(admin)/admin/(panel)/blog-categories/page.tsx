import type { Metadata } from "next";

import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { DeleteDialog } from "@/features/admin/content/delete-dialog";
import { Th } from "@/features/admin/content/list-kit";
import { deleteBlogCategory } from "@/features/admin/taxonomy/actions";
import { BlogCategoryDialog } from "@/features/admin/taxonomy/dialogs";
import { AdminPageHeader, EmptyState, Panel } from "@/features/admin/ui";
import { tones } from "@/lib/tones";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Danh mục bài viết" };

export default async function BlogCategoriesPage() {
  await requireUser("content.manage");
  const rows = await db.blogCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, slug: true, description: true, tone: true, sortOrder: true, _count: { select: { posts: true } } },
  });
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Danh mục bài viết" description="Hiển thị ở /blog và trang danh mục." actions={<BlogCategoryDialog />} />
      <Panel>
        {rows.length === 0 ? (
          <EmptyState title="Chưa có danh mục" />
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <Th>Danh mục</Th>
                <Th>Số bài</Th>
                <Th>Thứ tự</Th>
                <Th>
                  <span className="sr-only">Thao tác</span>
                </Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3">
                    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium", tones[r.tone].soft, tones[r.tone].fg)}>{r.name}</span>
                    <p className="mt-1 text-xs text-muted-foreground">{r.description}</p>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{r._count.posts}</td>
                  <td className="px-4 py-3 tabular-nums">{r.sortOrder}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <BlogCategoryDialog value={r} />
                      <DeleteDialog id={r.id} label={r.name} action={deleteBlogCategory} compact description="Bài viết trong danh mục sẽ chuyển về 'không có danh mục'." />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
