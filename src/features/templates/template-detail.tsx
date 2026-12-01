import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Eye } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { Breadcrumbs } from "@/components/marketing/page-header";
import type { TemplateCardData, TemplateDetail } from "@/server/content/templates";
import { formatVnd } from "@/lib/utils";
import { templatePriceLabel } from "./price";
import { TemplateCard } from "./template-card";
import { TemplateStage } from "./template-stage";

type OptionalFeature = { key: string; name: string; description: string; priceType: "FIXED" | "FROM" | "QUOTE"; price: number | null };

/**
 * Trang chi tiết mẫu kiểu trang sản phẩm: trình xem lớn bên trái, thông tin + giá + hành động bên phải;
 * bên dưới là nội dung mẫu, chi phí, ghi chú bản xem trước và mẫu liên quan.
 * Dùng chung cho trang công khai và trang xem trước trong Admin (`preview`).
 */
export function TemplateDetailView({
  template: t,
  related,
  optionalFeatures,
  preview = false,
}: {
  template: TemplateDetail;
  related: TemplateCardData[];
  optionalFeatures: OptionalFeature[];
  preview?: boolean;
}) {
  const quoteHref = `/quote?template=${encodeURIComponent(t.slug)}`;
  const viewerHref = `/templates/${t.slug}/demo`;
  const hasImages = Boolean(t.media.coverDesktop || t.media.coverMobile);
  const showDescription = t.description.trim() && t.description.trim() !== t.summary.trim();

  return (
    <>
      <section aria-labelledby="template-title" className="border-b border-border">
        <Container className="pb-12 pt-8 sm:pb-16 sm:pt-10">
          {!preview && <Breadcrumbs items={[{ label: "Website mẫu", href: "/templates" }, { label: t.name, href: `/templates/${t.slug}` }]} />}
          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-8">
            <div className="lg:col-span-4 lg:col-start-9 lg:row-start-1">
              <p className="text-sm font-medium text-muted-foreground">
                {t.category.name}
                {t.stageLabel && <> · {t.stageLabel}</>}
              </p>
              <h1 id="template-title" className="mt-3 font-display text-display font-semibold text-heading">{t.name}</h1>
              <p className="mt-4 text-lede text-muted-foreground">{t.summary}</p>
            </div>

            <div className="min-w-0 lg:col-span-8 lg:row-span-2 lg:row-start-1">
              <TemplateStage name={t.name} media={t.media} />
            </div>

            <div className="lg:col-span-4 lg:col-start-9 lg:row-start-2">
              <div className="border-t border-border pt-6">
                <p className="text-sm text-muted-foreground">Giá triển khai</p>
                <p className="mt-1 font-display text-3xl font-semibold tracking-[-0.03em] text-heading">
                  {t.priceFrom === null ? "Báo giá theo phạm vi" : `Từ ${formatVnd(t.priceFrom)}`}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t.priceFrom === null
                    ? "Chi phí phụ thuộc nội dung, chức năng và mức tùy chỉnh. KDigital gửi báo giá sau khi trao đổi phạm vi."
                    : t.priceStatus === "PROPOSED"
                      ? "Giá tham khảo cho phạm vi tùy chỉnh tiêu chuẩn; giá chính thức chốt trong báo giá."
                      : "Giá cho phạm vi tùy chỉnh tiêu chuẩn của mẫu."}
                </p>
              </div>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Button asChild size="lg" className="w-full sm:flex-1 lg:flex-none">
                  <Link href={quoteHref}>Đăng ký dùng mẫu này <ArrowRight aria-hidden /></Link>
                </Button>
                {hasImages && !preview && (
                  <Button asChild size="lg" variant="secondary" className="w-full sm:flex-1 lg:flex-none">
                    <Link href={viewerHref}>
                      <Eye aria-hidden /> {t.demoUrl ? "Xem bản demo" : "Xem toàn bộ giao diện"}
                    </Link>
                  </Button>
                )}
              </div>
              <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-border pt-6 text-sm">
                <div>
                  <dt className="text-muted-foreground">Ngành</dt>
                  <dd className="mt-0.5 font-medium text-heading">{t.industry}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Loại website</dt>
                  <dd className="mt-0.5 font-medium text-heading">{t.category.name}</dd>
                </div>
                {t.pages.length > 0 && (
                  <div>
                    <dt className="text-muted-foreground">Số trang mẫu</dt>
                    <dd className="mt-0.5 font-medium text-heading">{t.pages.length} trang</dd>
                  </div>
                )}
                {t.code && (
                  <div>
                    <dt className="text-muted-foreground">Mã mẫu</dt>
                    <dd className="mt-0.5 font-medium tabular-nums text-heading">{t.code}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="template-scope-title" className="py-16 sm:py-24">
        <Container>
          <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
            <h2 id="template-scope-title" className="font-display text-h2 font-semibold text-heading lg:col-span-4">Mẫu gồm những gì</h2>
            {showDescription && <p className="max-w-[62ch] text-lede text-muted-foreground lg:col-span-7 lg:col-start-6">{t.description}</p>}
          </div>
          <div className="mt-10 grid gap-10 border-t border-border pt-10 md:grid-cols-3 md:gap-8">
            <ListBlock title="Tính năng" items={t.features} />
            <ListBlock title="Các trang" items={t.pages} numbered />
            <ListBlock title="Tùy chỉnh theo thương hiệu" items={t.customizationScope.length ? t.customizationScope : ["Phạm vi tùy chỉnh được trao đổi khi nhận yêu cầu."]} />
          </div>
        </Container>
      </section>

      <section aria-labelledby="template-cost-title" className="border-y border-border bg-surface py-16 sm:py-24">
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <h2 id="template-cost-title" className="font-display text-h2 font-semibold text-heading">Chi phí triển khai</h2>
            <p className="mt-4 font-display text-2xl font-semibold tracking-[-0.02em] text-heading">{templatePriceLabel(t.priceFrom, "long")}</p>
            {t.deliveryNotes && <p className="mt-4 max-w-[48ch] text-[0.9375rem] leading-relaxed text-muted-foreground">{t.deliveryNotes}</p>}
            <Button asChild className="mt-7">
              <Link href={quoteHref}>Nhận báo giá cho mẫu này</Link>
            </Button>
          </div>
          {optionalFeatures.length > 0 && (
            <div className="lg:col-span-7 lg:col-start-6">
              <h3 className="text-sm font-semibold text-heading">Có thể bổ sung</h3>
              <ul className="mt-3 divide-y divide-border border-y border-border">
                {optionalFeatures.map((f) => (
                  <li key={f.key} className="grid gap-1 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
                    <div>
                      <p className="font-medium text-heading">{f.name}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{f.description}</p>
                    </div>
                    <p className="text-sm font-semibold text-heading sm:text-right">
                      {f.priceType === "QUOTE" || f.price === null ? "Báo giá riêng" : f.priceType === "FROM" ? `Từ ${formatVnd(f.price)}` : formatVnd(f.price)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Container>
      </section>

      {(t.previewNote || t.sourceNote) && (
        <section aria-labelledby="template-note-title" className="py-10 sm:py-12">
          <Container className="grid gap-3 lg:grid-cols-12 lg:gap-10">
            <h2 id="template-note-title" className="text-sm font-semibold text-heading lg:col-span-4">Về bản xem trước</h2>
            <div className="max-w-[80ch] space-y-3 text-sm leading-relaxed text-muted-foreground lg:col-span-8">
              {t.previewNote && <p>{t.previewNote}</p>}
              {t.sourceNote && (
                <p>
                  {t.sourceNote}{" "}
                  {t.sourceUrl && (
                    <a href={t.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-medium text-heading underline underline-offset-4">
                      Nguồn: {t.sourceLabel || t.sourceUrl} <ArrowUpRight className="size-3.5" aria-hidden />
                    </a>
                  )}
                </p>
              )}
            </div>
          </Container>
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="border-t border-border py-16 sm:py-24">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="related-title" className="font-display text-h2 font-semibold text-heading">Mẫu liên quan</h2>
              <Link href="/templates" className="inline-flex items-center gap-1.5 text-sm font-semibold text-heading underline-offset-4 hover:underline">
                Tất cả website mẫu <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            <ul className="mt-10 grid grid-cols-1 gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <li key={r.id}>
                  <TemplateCard template={r} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}
    </>
  );
}

function ListBlock({ title, items, numbered = false }: { title: string; items: string[]; numbered?: boolean }) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="text-sm font-semibold text-heading">{title}</h3>
      <ul className="mt-4 flex flex-col">
        {items.map((item, i) => (
          <li key={`${item}-${i}`} className="flex gap-3 border-b border-border py-3 text-[0.9375rem] leading-relaxed text-foreground">
            {numbered ? (
              <span className="w-5 shrink-0 pt-px text-sm tabular-nums text-muted-foreground">{i + 1}</span>
            ) : (
              <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
            )}
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
