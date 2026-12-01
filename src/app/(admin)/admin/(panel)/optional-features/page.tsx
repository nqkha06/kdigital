import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { NewButton } from "@/features/admin/content/list-kit";
import { AdminPageHeader, EmptyState, Panel } from "@/features/admin/ui";
import { formatVnd } from "@/lib/utils";

export const metadata: Metadata = { title: "Tính năng bổ sung" };

export default async function OptionalFeaturesPage() {
  await requireUser("content.manage");
  const rows = await db.optionalFeature.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return <div className="flex flex-col gap-6">
    <AdminPageHeader title="Tính năng bổ sung" description="Giá và lựa chọn hiển thị trong form báo giá website." actions={<NewButton href="/admin/optional-features/new" label="Thêm tính năng" />} />
    <Panel>{rows.length === 0 ? <EmptyState title="Chưa có tính năng bổ sung" /> : <div className="divide-y divide-border">
      {rows.map((row) => <Link key={row.id} href={`/admin/optional-features/${row.id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-surface-2/50">
        <span><strong className="block text-heading">{row.name}</strong><span className="text-sm text-muted-foreground">{row.description}</span></span>
        <span className="shrink-0 text-sm text-muted-foreground">{!row.isActive ? "Ẩn" : row.priceType === "QUOTE" || row.price === null ? "Báo riêng" : `${row.priceType === "FROM" ? "Từ " : ""}${formatVnd(row.price)}`}</span>
      </Link>)}
    </div>}</Panel>
  </div>;
}
