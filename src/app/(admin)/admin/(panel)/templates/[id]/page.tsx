import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink, Eye } from "lucide-react";

import { Button } from "@/components/ui/button";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { DeleteDialog } from "@/features/admin/content/delete-dialog";
import { PublishPill } from "@/features/admin/content/list-kit";
import { deleteTemplate } from "@/features/admin/templates/actions";
import { DuplicateTemplateButton } from "@/features/admin/templates/duplicate-button";
import { TemplateForm, type TemplateFormValues } from "@/features/admin/templates/template-form";
import { AdminPageHeader } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Sửa website mẫu" };

const empty: TemplateFormValues = {
  name: "",
  code: "",
  slug: "",
  categoryId: "",
  industry: "",
  stageLabel: "",
  summary: "",
  description: "",
  pages: "",
  features: "",
  priceFrom: "",
  priceStatus: "PROPOSED",
  customizationScope: "",
  deliveryNotes: "",
  previewNote: "",
  sourceLabel: "",
  sourceUrl: "",
  sourceNote: "",
  sourceProductRef: "",
  demoUrl: "",
  featured: false,
  images: [],
  seoTitle: "",
  seoDescription: "",
  sortOrder: 0,
  isPublished: false,
};

export default async function AdminTemplateEditPage({ params, searchParams }: PageProps<"/admin/templates/[id]">) {
  await requireUser("content.manage");
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === "new";
  const [row, categories, industries] = await Promise.all([
    isNew ? null : db.template.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } } } }),
    db.templateCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
    db.template.findMany({ distinct: ["industry"], orderBy: { industry: "asc" }, select: { industry: true } }),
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
        stageLabel: row.stageLabel ?? "",
        summary: row.summary,
        description: row.description,
        pages: row.pages.join("\n"),
        features: row.features.join("\n"),
        priceFrom: row.priceFrom?.toString() ?? "",
        priceStatus: row.priceStatus,
        customizationScope: row.customizationScope.join("\n"),
        deliveryNotes: row.deliveryNotes ?? "",
        previewNote: row.previewNote ?? "",
        sourceLabel: row.sourceLabel ?? "",
        sourceUrl: row.sourceUrl ?? "",
        sourceNote: row.sourceNote ?? "",
        sourceProductRef: row.sourceProductRef ?? "",
        demoUrl: row.demoUrl ?? "",
        featured: row.featured,
        images: row.images.map((i) => ({ url: i.url, alt: i.alt, label: i.label, kind: i.kind, device: i.device })),
        seoTitle: row.seoTitle ?? "",
        seoDescription: row.seoDescription ?? "",
        sortOrder: row.sortOrder,
        isPublished: row.isPublished,
      }
    : empty;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/templates" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-heading">
        <ChevronLeft className="size-4" aria-hidden />
        Danh sách website mẫu
      </Link>
      <AdminPageHeader
        title={row ? row.name : "Thêm website mẫu"}
        description={row ? undefined : "Mẫu mới được lưu ở dạng bản nháp cho đến khi bạn bấm Xuất bản."}
        actions={
          row && (
            <>
              <PublishPill published={row.isPublished} labels={["Đã xuất bản", "Bản nháp"]} />
              <Button asChild variant="secondary" size="sm">
                <a href={`/admin/templates/${row.id}/preview`} target="_blank" rel="noopener noreferrer">
                  <Eye aria-hidden />
                  Xem trước
                </a>
              </Button>
              {row.isPublished && (
                <Button asChild variant="secondary" size="sm">
                  <a href={`/templates/${row.slug}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink aria-hidden />
                    Trên website
                  </a>
                </Button>
              )}
              <DuplicateTemplateButton id={row.id} />
              <DeleteDialog id={row.id} label={row.name} action={deleteTemplate} description="Mẫu và toàn bộ ảnh gắn với mẫu sẽ bị xoá. Yêu cầu báo giá đã gửi vẫn được giữ. Thao tác không thể hoàn tác." />
            </>
          )
        }
      />
      {(sp.duplicated || sp.saved) && (
        <p role="status" className="rounded-md border border-border bg-surface px-4 py-3 text-sm text-heading">
          {sp.duplicated ? "Đã tạo bản sao ở dạng bản nháp. Đổi tên, slug rồi xuất bản khi sẵn sàng." : "Đã tạo website mẫu."}
        </p>
      )}
      <TemplateForm key={row?.updatedAt.toISOString() ?? "new"} values={values} categories={categories} industries={industries.map((i) => i.industry)} />
    </div>
  );
}
