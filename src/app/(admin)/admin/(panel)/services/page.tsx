import type { Metadata } from "next";
import Link from "next/link";

import type { Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { NewButton, PublishPill, SearchBar, Th } from "@/features/admin/content/list-kit";
import { PAGE_SIZE, parseListParams } from "@/features/admin/list-params";
import { AdminPageHeader, EmptyState, Pagination, Panel, formatDateTime, hrefBuilder } from "@/features/admin/ui";
import { ServiceIcon } from "@/lib/service-icons";
import { tones } from "@/lib/tones";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dịch vụ" };

export default async function AdminServicesPage({ searchParams }: PageProps<"/admin/services">) {
  await requireUser("content.manage");
  const raw = await searchParams;
  const { q, page, skip, take } = parseListParams(raw, ["sortOrder"] as const, "sortOrder");
  const where: Prisma.ServiceWhereInput = q
    ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }] }
    : {};
  const [total, rows] = await Promise.all([
    db.service.count({ where }),
    db.service.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      skip,
      take,
      select: { id: true, name: true, slug: true, icon: true, tone: true, isPublished: true, updatedAt: true },
    }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = hrefBuilder("/admin/services", { q, page: String(page) });

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Dịch vụ" description="Dịch vụ hiển thị ở trang chủ, menu và /services." actions={<NewButton href="/admin/services/new" label="Thêm dịch vụ" />} />
      <Panel>
        <SearchBar action="/admin/services" q={q} placeholder="Tên hoặc slug…" />
        {rows.length === 0 ? (
          <EmptyState title={q ? "Không có kết quả" : "Chưa có dịch vụ"} body={q ? "Thử từ khoá khác." : "Thêm dịch vụ đầu tiên để hiển thị trên website."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <Th>Dịch vụ</Th>
                  <Th>Trạng thái</Th>
                  <Th>Cập nhật</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/services/${r.id}`} className="flex items-center gap-3">
                        <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-md", tones[r.tone].soft, tones[r.tone].fg)}>
                          <ServiceIcon name={r.icon} className="size-4" />
                        </span>
                        <span>
                          <span className="block font-medium text-heading hover:text-primary">{r.name}</span>
                          <span className="text-xs text-muted-foreground">/services/{r.slug}</span>
                        </span>
                      </Link>
                    </td>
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
