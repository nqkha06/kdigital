import type { Metadata } from "next";
import Link from "next/link";

import type { Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { NewButton, PublishPill, SearchBar, Th } from "@/features/admin/content/list-kit";
import { PAGE_SIZE, parseListParams } from "@/features/admin/list-params";
import { AdminPageHeader, EmptyState, Pagination, Panel, formatDateTime, hrefBuilder } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Dự án" };

export default async function AdminProjectsPage({ searchParams }: PageProps<"/admin/projects">) {
  await requireUser("content.manage");
  const raw = await searchParams;
  const { q, page, skip, take } = parseListParams(raw, ["sortOrder"] as const, "sortOrder");
  const where: Prisma.ProjectWhereInput = q
    ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { client: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }] }
    : {};
  const [total, rows] = await Promise.all([
    db.project.count({ where }),
    db.project.findMany({ where, orderBy: [{ sortOrder: "asc" }, { year: "desc" }], skip, take, select: { id: true, name: true, client: true, year: true, isPublished: true, updatedAt: true } }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = hrefBuilder("/admin/projects", { q, page: String(page) });

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Dự án" description="Case study hiển thị ở /projects. Chỉ đăng dự án được khách hàng cho phép." actions={<NewButton href="/admin/projects/new" label="Thêm dự án" />} />
      <Panel>
        <SearchBar action="/admin/projects" q={q} placeholder="Tên dự án, khách hàng…" />
        {rows.length === 0 ? (
          <EmptyState title={q ? "Không có kết quả" : "Chưa có dự án"} body={q ? undefined : "Khi chưa có dự án hiển thị, trang công khai tự hiện thông báo “Hồ sơ dự án đang được biên tập”."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <Th>Dự án</Th>
                  <Th>Năm</Th>
                  <Th>Trạng thái</Th>
                  <Th>Cập nhật</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/projects/${r.id}`} className="font-medium text-heading hover:text-primary">
                        {r.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">{r.client}</p>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{r.year}</td>
                    <td className="px-4 py-3">
                      <PublishPill published={r.isPublished} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground tabular-nums">{formatDateTime(r.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={Math.min(page, pageCount)} pageCount={pageCount} total={total} buildHref={href} />
      </Panel>
    </div>
  );
}
