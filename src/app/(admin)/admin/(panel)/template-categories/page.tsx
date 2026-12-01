import type { Metadata } from "next";

import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { DeleteDialog } from "@/features/admin/content/delete-dialog";
import { Th } from "@/features/admin/content/list-kit";
import { deleteTemplateCategory } from "@/features/admin/taxonomy/actions";
import { TemplateCategoryDialog } from "@/features/admin/taxonomy/dialogs";
import { AdminPageHeader, EmptyState, Panel } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Danh mục mẫu" };

export default async function TemplateCategoriesPage() {
  await requireUser("content.manage");
  const rows = await db.templateCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, slug: true, sortOrder: true, _count: { select: { templates: true } } },
  });
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Danh mục website mẫu" description="Dùng để lọc ở trang /templates." actions={<TemplateCategoryDialog />} />
      <Panel>
        {rows.length === 0 ? (
          <EmptyState title="Chưa có danh mục" body="Tạo danh mục trước khi thêm website mẫu." />
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <Th>Danh mục</Th>
                <Th>Số mẫu</Th>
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
                    <p className="font-medium text-heading">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.slug}</p>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{r._count.templates}</td>
                  <td className="px-4 py-3 tabular-nums">{r.sortOrder}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <TemplateCategoryDialog value={r} />
                      <DeleteDialog id={r.id} label={r.name} action={deleteTemplateCategory} compact />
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
