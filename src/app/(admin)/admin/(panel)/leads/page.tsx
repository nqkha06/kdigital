import type { Metadata } from "next";
import Link from "next/link";

import { Select } from "@/components/ui/form-controls";
import type { Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { LEAD_STATUSES, labelWebsiteType, typeLabels } from "@/features/admin/leads/labels";
import { ListFilters } from "@/features/admin/leads/list-filters";
import { StatusPill } from "@/features/admin/leads/status-pill";
import { PAGE_SIZE, parseListParams, pickEnum } from "@/features/admin/list-params";
import { AdminPageHeader, EmptyState, Pagination, Panel, SortHeader, formatDateTime, hrefBuilder } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Leads / Báo giá" };

const SORTS = ["createdAt", "fullName", "status"] as const;
const TYPES = ["QUOTE", "CONTACT"] as const;

export default async function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  await requireUser("leads.view");
  const raw = await searchParams;
  const { q, sort, dir, page, skip, take } = parseListParams(raw, SORTS, "createdAt");
  const status = pickEnum(raw.status, LEAD_STATUSES);
  const type = pickEnum(raw.type, TYPES);

  const where: Prisma.QuoteRequestWhereInput = {
    ...(status ? { status } : {}),
    ...(type ? { type } : {}),
    ...(q
      ? {
          OR: [
            { fullName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
            { company: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    db.quoteRequest.count({ where }),
    db.quoteRequest.findMany({
      where,
      orderBy: [{ [sort]: dir }, { id: "desc" }],
      skip,
      take,
      select: { id: true, type: true, status: true, fullName: true, email: true, phone: true, websiteType: true, createdAt: true, _count: { select: { notes: true } } },
    }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = hrefBuilder("/admin/leads", { q, status, type, sort, dir, page: String(page) });

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Leads / Báo giá" description="Yêu cầu báo giá và liên hệ gửi từ website." />

      <Panel>
        <ListFilters
          action="/admin/leads"
          q={q}
          status={status}
          sort={sort}
          dir={dir}
          extra={
            <>
              <label htmlFor="type" className="sr-only">
                Loại yêu cầu
              </label>
              <Select id="type" name="type" defaultValue={type ?? ""} className="md:w-40">
                <option value="">Mọi loại</option>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {typeLabels[t]}
                  </option>
                ))}
              </Select>
            </>
          }
        />

        {rows.length === 0 ? (
          <EmptyState
            title={q || status || type ? "Không có kết quả phù hợp" : "Chưa có yêu cầu nào"}
            body={q || status || type ? "Thử bỏ bớt bộ lọc hoặc đổi từ khoá." : "Yêu cầu từ trang Báo giá và Liên hệ sẽ xuất hiện ở đây."}
            action={
              q || status || type ? (
                <Link href="/admin/leads" className="text-sm font-medium text-primary hover:underline underline-offset-4">
                  Xoá bộ lọc
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <SortHeader label="Khách hàng" column="fullName" sort={sort} dir={dir} buildHref={href} />
                  <th scope="col" className="px-4 py-3 text-left font-medium">
                    Loại
                  </th>
                  <th scope="col" className="px-4 py-3 text-left font-medium">
                    Nhu cầu
                  </th>
                  <SortHeader label="Trạng thái" column="status" sort={sort} dir={dir} buildHref={href} />
                  <SortHeader label="Ngày gửi" column="createdAt" sort={sort} dir={dir} buildHref={href} />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/leads/${r.id}`} className="font-medium text-heading hover:text-primary">
                        {r.fullName}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {r.email}
                        {r.phone ? `, ${r.phone}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-foreground">{typeLabels[r.type]}</td>
                    <td className="px-4 py-3 text-foreground">
                      {labelWebsiteType(r.websiteType) ?? "—"}
                      {r._count.notes > 0 && <span className="ml-2 text-xs text-muted-foreground">({r._count.notes} ghi chú)</span>}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={r.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground tabular-nums">{formatDateTime(r.createdAt)}</td>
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
