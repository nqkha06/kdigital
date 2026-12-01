import type { Metadata } from "next";
import Link from "next/link";

import type { Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { NewButton, PublishPill, SearchBar, Th } from "@/features/admin/content/list-kit";
import { PAGE_SIZE, parseListParams } from "@/features/admin/list-params";
import { AdminPageHeader, EmptyState, Pagination, Panel, formatDateTime, hrefBuilder } from "@/features/admin/ui";
import { formatVnd } from "@/lib/utils";

export const metadata: Metadata = { title: "Website mẫu" };

export default async function AdminTemplatesPage({ searchParams }: PageProps<"/admin/templates">) {
  await requireUser("content.manage");
  const raw = await searchParams;
  const { q, page, skip, take } = parseListParams(raw, ["sortOrder"] as const, "sortOrder");
  const where: Prisma.TemplateWhereInput = q
    ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { industry: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }] }
    : {};
  const [total, rows] = await Promise.all([
    db.template.count({ where }),
    db.template.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      skip,
      take,
      select: { id: true, code: true, name: true, slug: true, industry: true, priceFrom: true, priceStatus: true, featured: true, isPublished: true, updatedAt: true, accent: true, category: { select: { name: true } }, _count: { select: { images: true } } },
    }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = hrefBuilder("/admin/templates", { q, page: String(page) });

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Website mẫu" description="Mẫu giao diện hiển thị ở /templates." actions={<NewButton href="/admin/templates/new" label="Thêm mẫu" />} />
      <Panel>
        <SearchBar action="/admin/templates" q={q} placeholder="Tên, ngành, slug…" />
        {rows.length === 0 ? (
          <EmptyState title={q ? "Không có kết quả" : "Chưa có website mẫu"} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <Th>Mẫu</Th>
                  <Th>Danh mục</Th>
                  <Th>Ảnh tải lên</Th>
                  <Th>Giá triển khai</Th>
                  <Th>Trạng thái</Th>
                  <Th>Cập nhật</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/templates/${r.id}`} className="flex items-center gap-3">
                        <span className="size-3 shrink-0 rounded-full" style={{ background: r.accent }} aria-hidden />
                        <span>
                          <span className="block font-medium text-heading hover:text-primary">{r.name}</span>
                          <span className="text-xs text-muted-foreground">{r.industry}</span>
                          {r.code && <span className="block text-xs text-muted-foreground">{r.code}</span>}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">{r.category.name}</td>
                    <td className="px-4 py-3 tabular-nums">{r._count.images}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{r.priceFrom === null ? "Báo riêng" : formatVnd(r.priceFrom)}<span className="block text-xs text-muted-foreground">{r.priceStatus === "PROPOSED" ? "Đề xuất" : "Đã duyệt"}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <PublishPill published={r.isPublished} />
                        {r.featured && <span className="rounded-full bg-tone-amber-soft px-2.5 py-0.5 text-xs font-medium text-tone-amber">Nổi bật</span>}
                      </div>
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
