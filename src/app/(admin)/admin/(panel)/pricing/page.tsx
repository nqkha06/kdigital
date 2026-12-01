import type { Metadata } from "next";

import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { DeleteDialog } from "@/features/admin/content/delete-dialog";
import { PublishPill, Th } from "@/features/admin/content/list-kit";
import { deletePricingPackage } from "@/features/admin/pricing/actions";
import { PricingDialog } from "@/features/admin/pricing/pricing-dialog";
import { AdminPageHeader, EmptyState, Panel } from "@/features/admin/ui";
import { formatVnd } from "@/lib/utils";

export const metadata: Metadata = { title: "Gói giá" };

const groups = [
  { key: "WEBSITE" as const, title: "Thiết kế website", hint: "Hiển thị ở trang chủ và /pricing." },
  { key: "TRAFFIC" as const, title: "Traffic User", hint: "Hiển thị ở /traffic và /traffic/pricing." },
];

export default async function AdminPricingPage() {
  await requireUser("content.manage");
  const rows = await db.pricingPackage.findMany({ orderBy: [{ group: "asc" }, { sortOrder: "asc" }] });

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Gói giá" description="Để trống giá nếu chưa công bố — website sẽ hiển thị “Báo giá theo phạm vi”." />
      {groups.map((g) => {
        const list = rows.filter((r) => r.group === g.key);
        return (
          <Panel key={g.key} title={g.title} actions={<PricingDialog group={g.key} />}>
            <p className="border-b border-border px-5 py-2.5 text-xs text-muted-foreground">{g.hint}</p>
            {list.length === 0 ? (
              <EmptyState title="Chưa có gói nào" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="border-b border-border text-muted-foreground">
                    <tr>
                      <Th>Gói</Th>
                      <Th>Giá</Th>
                      <Th>Trạng thái</Th>
                      <Th>
                        <span className="sr-only">Thao tác</span>
                      </Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {list.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-heading">
                            {r.name}
                            {r.highlighted && <span className="ml-2 rounded-full bg-tone-amber-soft px-2 py-0.5 text-xs font-medium text-tone-amber">Đề xuất</span>}
                          </p>
                          <p className="text-xs text-muted-foreground">Mã: {r.key}</p>
                        </td>
                        <td className="px-4 py-3 tabular-nums">{r.priceFrom !== null ? `Từ ${formatVnd(r.priceFrom)}${r.priceSuffix ?? ""}` : "Chưa công bố"}</td>
                        <td className="px-4 py-3">
                          <PublishPill published={r.isPublished} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <PricingDialog value={r} />
                            <DeleteDialog id={r.id} label={r.name} action={deletePricingPackage} compact />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        );
      })}
    </div>
  );
}
