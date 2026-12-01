import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/skeleton";
import { CtaBand } from "@/components/marketing/cta-band";
import { Breadcrumbs } from "@/components/marketing/page-header";
import { catalogHref } from "@/features/templates/catalog-href";
import { CatalogPagination } from "@/features/templates/catalog-pagination";
import { CatalogToolbar } from "@/features/templates/catalog-toolbar";
import { TemplateCard } from "@/features/templates/template-card";
import { getTemplateCatalog, getTemplateFilters, parseTemplateParams, TEMPLATE_PAGE_SIZE } from "@/server/content/templates";

export const metadata: Metadata = {
  title: "Website mẫu",
  description: "Kho website mẫu do KDigital thiết kế theo ngành: bán hàng, dịch vụ, studio, landing page. Xem ảnh chụp, bản demo và giá triển khai tham khảo.",
  alternates: { canonical: "/templates" },
  openGraph: { title: "Website mẫu | KDigital", description: "Xem ảnh chụp, bản demo và giá triển khai tham khảo của các mẫu website KDigital." },
};

export default function TemplatesPage({ searchParams }: PageProps<"/templates">) {
  return (
    <>
      <header className="border-b border-border">
        <Container className="pb-10 pt-8 sm:pb-12 sm:pt-10">
          <Breadcrumbs items={[{ label: "Website mẫu", href: "/templates" }]} />
          <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
            <h1 className="font-display text-display-xl font-semibold text-heading lg:col-span-7">Website mẫu</h1>
            <p className="max-w-[46ch] text-lede text-muted-foreground lg:col-span-5 lg:pb-2">
              Mỗi mẫu có ảnh chụp thật trên desktop và điện thoại, danh sách trang, tính năng và giá triển khai tham khảo. Chọn mẫu, KDigital tùy chỉnh theo thương hiệu của bạn.
            </p>
          </div>
        </Container>
      </header>

      <section id="mau" aria-label="Danh sách website mẫu" className="scroll-mt-16 py-10 sm:py-12">
        <Container>
          <Suspense fallback={<CatalogSkeleton />}>
            <Catalog searchParams={searchParams} />
          </Suspense>
        </Container>
      </section>

      <CtaBand
        title="Chưa thấy mẫu cho ngành của bạn?"
        body="KDigital thiết kế giao diện riêng theo thương hiệu, sản phẩm và khách hàng của bạn. Gửi mô tả ngắn để nhận đề xuất phạm vi và chi phí."
        primary={{ label: "Yêu cầu thiết kế riêng", href: "/quote" }}
        secondary={{ label: "Trao đổi với KDigital", href: "/contact" }}
      />
    </>
  );
}

async function Catalog({ searchParams }: Pick<PageProps<"/templates">, "searchParams">) {
  const params = parseTemplateParams(await searchParams);
  const [filters, result] = await Promise.all([getTemplateFilters(), getTemplateCatalog(params)]);
  const query = { q: params.q || undefined, category: params.category, industry: params.industry };
  const filtered = Boolean(query.q || query.category || query.industry);

  if (filters.total === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed border-border-strong p-8 sm:p-12">
        <h2 className="font-display text-2xl font-semibold text-heading">Kho mẫu đang được cập nhật</h2>
        <p className="max-w-[56ch] text-muted-foreground">Hiện chưa có website mẫu nào được xuất bản. Bạn vẫn có thể gửi yêu cầu để KDigital thiết kế giao diện riêng.</p>
        <Button asChild><Link href="/quote">Yêu cầu báo giá</Link></Button>
      </div>
    );
  }

  const from = (result.page - 1) * TEMPLATE_PAGE_SIZE + 1;
  const to = from + result.items.length - 1;

  return (
    <>
      <CatalogToolbar filters={filters} current={query} />
      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-3 border-b border-border pb-4 text-sm text-muted-foreground">
        <p aria-live="polite">
          {result.total === 0 ? "Không có mẫu phù hợp" : result.pageCount > 1 ? `${from}–${to} trong ${result.total} mẫu` : `${result.total} mẫu`}
          {query.q && <> cho “<span className="font-medium text-heading">{query.q}</span>”</>}
        </p>
        {filtered && (
          <Link href={catalogHref({})} scroll={false} className="font-medium text-heading underline-offset-4 hover:underline">
            Xoá bộ lọc
          </Link>
        )}
      </div>

      {result.items.length > 0 ? (
        <ul className="mt-8 grid grid-cols-1 gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((t, i) => (
            <li key={t.id}>
              <TemplateCard template={t} headingLevel="h2" priority={i < 3} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 flex flex-col items-start gap-4 rounded-lg bg-surface-2 p-8 sm:p-10">
          <SearchX className="size-6 text-muted-foreground" aria-hidden />
          <div>
            <h2 className="text-lg font-semibold text-heading">Không tìm thấy mẫu khớp bộ lọc</h2>
            <p className="mt-1 max-w-[56ch] text-muted-foreground">Thử bỏ bớt điều kiện lọc hoặc dùng từ khoá khác. Nếu ngành của bạn chưa có mẫu, KDigital có thể thiết kế riêng.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="secondary"><Link href={catalogHref({})} scroll={false}>Xoá bộ lọc</Link></Button>
            <Button asChild><Link href="/quote">Yêu cầu thiết kế riêng</Link></Button>
          </div>
        </div>
      )}

      <CatalogPagination query={query} page={result.page} pageCount={result.pageCount} />
    </>
  );
}

function CatalogSkeleton() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Đang tải website mẫu…</span>
      <div className="flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-28 rounded-full" />)}
      </div>
      <div className="mt-12 grid grid-cols-1 gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i}>
            <Skeleton className="aspect-[16/11] w-full rounded-lg" />
            <Skeleton className="mt-4 h-6 w-1/2" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
