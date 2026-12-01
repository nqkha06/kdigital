import type { Metadata } from "next";
import Link from "next/link";

import type { Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { LEAD_STATUSES, labelPackage, labelTrafficGoal } from "@/features/admin/leads/labels";
import { ListFilters } from "@/features/admin/leads/list-filters";
import { StatusPill } from "@/features/admin/leads/status-pill";
import { PAGE_SIZE, parseListParams, pickEnum } from "@/features/admin/list-params";
import { AdminPageHeader, EmptyState, Pagination, Panel, SortHeader, formatDateTime, hrefBuilder } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Traffic Inquiries" };

const SORTS = ["createdAt", "fullName", "status"] as const;

export default async function TrafficInquiriesPage({ searchParams }: PageProps<"/admin/traffic">) {
  await requireUser("traffic.view");
  const raw = await searchParams;
  const { q, sort, dir, page, skip, take } = parseListParams(raw, SORTS, "createdAt");
  const status = pickEnum(raw.status, LEAD_STATUSES);

  const where: Prisma.TrafficInquiryWhereInput = {
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { fullName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
            { websiteUrl: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    db.trafficInquiry.count({ where }),
    db.trafficInquiry.findMany({
      where,
      orderBy: [{ [sort]: dir }, { id: "desc" }],
      skip,
      take,
      select: { id: true, status: true, fullName: true, email: true, websiteUrl: true, goal: true, packageId: true, createdAt: true },
    }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = hrefBuilder("/admin/traffic", { q, status, sort, dir, page: String(page) });

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Traffic Inquiries" description="Đăng ký tư vấn dịch vụ Traffic User." />
      <Panel>
        <ListFilters action="/admin/traffic" q={q} status={status} sort={sort} dir={dir} />
        {rows.length === 0 ? (
          <EmptyState
            title={q || status ? "Không có kết quả phù hợp" : "Chưa có đăng ký nào"}
            body={q || status ? "Thử bỏ bớt bộ lọc hoặc đổi từ khoá." : "Đăng ký từ khu vực /traffic sẽ xuất hiện ở đây."}
            action={
              q || status ? (
                <Link href="/admin/traffic" className="text-sm font-medium text-primary hover:underline underline-offset-4">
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
                    Website
                  </th>
                  <th scope="col" className="px-4 py-3 text-left font-medium">
                    Mục tiêu / gói
                  </th>
                  <SortHeader label="Trạng thái" column="status" sort={sort} dir={dir} buildHref={href} />
                  <SortHeader label="Ngày gửi" column="createdAt" sort={sort} dir={dir} buildHref={href} />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/traffic/${r.id}`} className="font-medium text-heading hover:text-primary">
                        {r.fullName}
                      </Link>
                      <p className="text-xs text-muted-foreground">{r.email}</p>
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-foreground">{r.websiteUrl.replace(/^https?:\/\//, "")}</td>
                    <td className="px-4 py-3 text-foreground">
                      {labelTrafficGoal(r.goal)}
                      {r.packageId && <p className="text-xs text-muted-foreground">{labelPackage(r.packageId)}</p>}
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
