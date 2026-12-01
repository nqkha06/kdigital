import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { DeleteDialog } from "@/features/admin/content/delete-dialog";
import { deleteTemplate } from "@/features/admin/templates/actions";
import { TemplateForm, type TemplateFormValues } from "@/features/admin/templates/template-form";
import { AdminPageHeader } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Sửa website mẫu" };

export default async function AdminTemplateEditPage({ params }: PageProps<"/admin/templates/[id]">) {
  await requireUser("content.manage");
  const { id } = await params;
  const isNew = id === "new";
  const [row, categories] = await Promise.all([
    isNew ? null : db.template.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } } } }),
    db.templateCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);
  if (!isNew && !row) notFound();

  const values: TemplateFormValues = row
    ? {
        id: row.id,
        code: row.code ?? "",
        name: row.name,
        slug: row.slug,
        categoryId: row.categoryId,
        industry: row.industry,
        summary: row.summary,
        description: row.description,
        layout: row.layout,
        accent: row.accent,
        pages: row.pages.join("\n"),
        features: row.features.join("\n"),
        priceFrom: row.priceFrom?.toString() ?? "",
        priceStatus: row.priceStatus,
        customizationScope: row.customizationScope.join("\n"),
        deliveryNotes: row.deliveryNotes ?? "",
        sourceProductRef: row.sourceProductRef ?? "",
        demoUrl: row.demoUrl ?? "",
        featured: row.featured,
        images: row.images.map((i) => ({ url: i.url, alt: i.alt })),
        seoTitle: row.seoTitle ?? "",
        seoDescription: row.seoDescription ?? "",
        sortOrder: row.sortOrder,
        isPublished: row.isPublished,
      }
    : {
        name: "",
        code: "",
        slug: "",
        categoryId: "",
        industry: "",
        summary: "",
        description: "",
        layout: "editorial",
        accent: "#2d5bff",
        pages: "",
        features: "",
        priceFrom: "",
        priceStatus: "PROPOSED",
        customizationScope: "",
        deliveryNotes: "",
        sourceProductRef: "",
        demoUrl: "",
        featured: false,
        images: [],
        seoTitle: "",
        seoDescription: "",
        sortOrder: 0,
        isPublished: true,
      };

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/templates" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-heading">
        <ChevronLeft className="size-4" aria-hidden />
        Danh sách website mẫu
      </Link>
      <AdminPageHeader
        title={row ? row.name : "Thêm website mẫu"}
        actions={
          row && (
            <>
              {row.isPublished && (
                <Button asChild variant="secondary" size="sm">
                  <a href={`/templates/${row.slug}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink aria-hidden />
                    Xem trên website
                  </a>
                </Button>
              )}
              <DeleteDialog id={row.id} label={row.name} action={deleteTemplate} />
            </>
          )
        }
      />
      <TemplateForm values={values} categories={categories} />
    </div>
  );
}
