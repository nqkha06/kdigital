import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { TemplateDetailView } from "@/features/templates/template-detail";
import { requireUser } from "@/server/auth";
import { getOptionalFeatures } from "@/server/content/queries";
import { getRelatedTemplates, getTemplateForPreview } from "@/server/content/templates";

export const metadata: Metadata = { title: "Xem trước website mẫu", robots: { index: false, follow: false } };

/** Xem trước mẫu (kể cả bản nháp) với giao diện công khai. Không cache, chỉ người có quyền nội dung. */
export default async function TemplatePreviewPage({ params }: PageProps<"/admin/templates/[id]/preview">) {
  await requireUser("content.manage");
  const { id } = await params;
  const t = await getTemplateForPreview(id);
  if (!t) notFound();
  const [related, optionalFeatures] = await Promise.all([getRelatedTemplates(t.slug, t.category.slug, t.industry), getOptionalFeatures()]);

  return (
    <>
      <div className="sticky top-0 z-50 bg-heading text-background">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-5 py-2.5 text-sm sm:px-8 lg:px-10">
          <p>
            <span className="font-semibold">Xem trước</span> · {t.isPublished ? "Mẫu đang hiển thị trên website" : "Bản nháp — khách chưa nhìn thấy"}
          </p>
          <Link href={`/admin/templates/${t.id}`} className="font-semibold underline underline-offset-4">Quay lại chỉnh sửa</Link>
        </div>
      </div>
      <div inert>
        <SiteHeader />
      </div>
      <main>
        <TemplateDetailView template={t} related={related} optionalFeatures={optionalFeatures} preview />
      </main>
      <SiteFooter />
    </>
  );
}
