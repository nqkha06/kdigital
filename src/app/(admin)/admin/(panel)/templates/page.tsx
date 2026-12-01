import type { Metadata } from "next";
import Image from "next/image";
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
  const status = raw.status === "published" || raw.status === "draft" ? raw.status : undefined;
  const where: Prisma.TemplateWhereInput = {
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { industry: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }, { code: { contains: q, mode: "insensitive" } }] } : {}),
    ...(status ? { isPublished: status === "published" } : {}),
  };
  const [total, rows] = await Promise.all([
    db.template.count({ where }),
    db.template.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      skip,
      take,
      select: { id: true, code: true, name: true, slug: true, industry: true, priceFrom: true, priceStatus: true, featured: true, isPublished: true, sortOrder: true, updatedAt: true, category: { select: { name: true } }, images: { where: { kind: "COVER", device: "DESKTOP" }, take: 1, select: { url: true } }, _count: { select: { images: true } } },
    }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = hrefBuilder("/admin/templates", { q, status, page: String(page) });

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Website mẫu" description="Nguồn dữ liệu duy nhất cho kho mẫu ở /templates, trang chủ và bảng giá. Bản nháp không hiển thị công khai." actions={<NewButton href="/admin/templates/new" label="Thêm mẫu" />} />
      <Panel>
        <SearchBar action="/admin/templates" q={q} placeholder="Tên, ngành, slug, mã…">
          <select name="status" defaultValue={status ?? ""} aria-label="Trạng thái" className="h-10 rounded-md border border-border-strong bg-surface px-3 text-sm">
            <option value="">Mọi trạng thái</option>
            <option value="published">Đã xuất bản</option>
            <option value="draft">Bản nháp</option>
          </select>
        </SearchBar>
        {rows.length === 0 ? (
          <EmptyState title={q || status ? "Không có kết quả" : "Chưa có website mẫu"} body={q || status ? undefined : "Thêm mẫu đầu tiên hoặc chạy npm run db:seed để nhập kho mẫu có sẵn."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <Th>Mẫu</Th>
                  <Th>Danh mục</Th>
                  <Th>Ảnh</Th>
                  <Th>Thứ tự</Th>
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
                        {r.images[0] ? (
                          <Image src={r.images[0].url} alt="" width={64} height={40} className="h-10 w-16 shrink-0 rounded border border-border object-cover object-top" />
                        ) : (
                          <span className="flex h-10 w-16 shrink-0 items-center justify-center rounded border border-dashed border-border-strong text-[10px] text-muted-foreground">Chưa ảnh</span>
                        )}
                        <span>
                          <span className="block font-medium text-heading hover:text-primary">{r.name}</span>
                          <span className="text-xs text-muted-foreground">{r.industry}</span>
                          {r.code && <span className="block text-xs text-muted-foreground">{r.code}</span>}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">{r.category.name}</td>
                    <td className="px-4 py-3 tabular-nums">{r._count.images}</td>
                    <td className="px-4 py-3 tabular-nums">{r.sortOrder}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{r.priceFrom === null ? "Báo riêng" : formatVnd(r.priceFrom)}<span className="block text-xs text-muted-foreground">{r.priceStatus === "PROPOSED" ? "Đề xuất" : "Đã duyệt"}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <PublishPill published={r.isPublished} labels={["Đã xuất bản", "Bản nháp"]} />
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
