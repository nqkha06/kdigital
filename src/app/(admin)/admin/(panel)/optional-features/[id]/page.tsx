import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { AdminPageHeader } from "@/features/admin/ui";
import { FeatureForm, type FeatureValues } from "@/features/admin/optional-features/feature-form";

export const metadata: Metadata = { title: "Sửa tính năng bổ sung" };

export default async function OptionalFeatureEditPage({ params }: PageProps<"/admin/optional-features/[id]">) {
  await requireUser("content.manage");
  const { id } = await params;
  const row = id === "new" ? null : await db.optionalFeature.findUnique({ where: { id } });
  if (id !== "new" && !row) notFound();
  const values: FeatureValues = row ? { id: row.id, key: row.key, name: row.name, description: row.description, priceType: row.priceType, price: row.price?.toString() ?? "", priceStatus: row.priceStatus, sortOrder: row.sortOrder, isActive: row.isActive } : { key: "", name: "", description: "", priceType: "QUOTE", price: "", priceStatus: "PROPOSED", sortOrder: 0, isActive: false };
  return <div className="flex flex-col gap-6">
    <Link href="/admin/optional-features" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-heading"><ChevronLeft className="size-4" aria-hidden />Tính năng bổ sung</Link>
    <AdminPageHeader title={row?.name ?? "Thêm tính năng"} />
    <FeatureForm values={values} />
  </div>;
}
