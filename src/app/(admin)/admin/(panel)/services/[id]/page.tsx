import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { DeleteDialog } from "@/features/admin/content/delete-dialog";
import { pairsToText } from "@/features/admin/content/server";
import { deleteService } from "@/features/admin/services/actions";
import { ServiceForm, type ServiceFormValues } from "@/features/admin/services/service-form";
import { AdminPageHeader } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Sửa dịch vụ" };

const empty: ServiceFormValues = {
  name: "",
  slug: "",
  short: "",
  description: "",
  priceFrom: "",
  priceStatus: "PROPOSED",
  priceNote: "",
  deliverables: "",
  icon: "layout-template",
  tone: "blue",
  headline: "",
  intro: "",
  features: "",
  audiences: "",
  tech: "",
  faqs: "",
  seoTitle: "",
  seoDescription: "",
  sortOrder: 0,
  isPublished: true,
};

export default async function AdminServiceEditPage({ params }: PageProps<"/admin/services/[id]">) {
  await requireUser("content.manage");
  const { id } = await params;
  const isNew = id === "new";
  const row = isNew ? null : await db.service.findUnique({ where: { id } });
  if (!isNew && !row) notFound();

  const values: ServiceFormValues = row
    ? {
        id: row.id,
        name: row.name,
        slug: row.slug,
        short: row.short,
        description: row.description,
        priceFrom: row.priceFrom?.toString() ?? "",
        priceStatus: row.priceStatus,
        priceNote: row.priceNote ?? "",
        deliverables: row.deliverables.join("\n"),
        icon: row.icon,
        tone: row.tone,
        headline: row.headline,
        intro: row.intro,
        features: pairsToText(row.features, ["title", "body"]),
        audiences: pairsToText(row.audiences, ["title", "body"]),
        tech: row.tech.join("\n"),
        faqs: pairsToText(row.faqs, ["q", "a"]),
        seoTitle: row.seoTitle ?? "",
        seoDescription: row.seoDescription ?? "",
        sortOrder: row.sortOrder,
        isPublished: row.isPublished,
      }
    : empty;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/services" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-heading">
        <ChevronLeft className="size-4" aria-hidden />
        Danh sách dịch vụ
      </Link>
      <AdminPageHeader
        title={row ? row.name : "Thêm dịch vụ"}
        actions={
          row && (
            <>
              {row.isPublished && (
                <Button asChild variant="secondary" size="sm">
                  <a href={`/services/${row.slug}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink aria-hidden />
                    Xem trên website
                  </a>
                </Button>
              )}
              <DeleteDialog id={row.id} label={row.name} action={deleteService} />
            </>
          )
        }
      />
      <ServiceForm values={values} />
    </div>
  );
}
