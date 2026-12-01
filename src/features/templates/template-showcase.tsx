import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Check } from "lucide-react";

import { Breadcrumbs } from "@/components/marketing/page-header";
import { Container } from "@/components/ui/section";
import type { ShowcaseImage, TemplateShowcaseData } from "@/content/template-showcases";
import { ShowcasePreview } from "./showcase-preview";

export type RelatedShowcase = { slug: string; name: string; category: string; image?: string | null };

function EditorialImage({ image, index, className = "" }: { image: ShowcaseImage; index: string; className?: string }) {
  return <figure className={className}>
    <div className="relative aspect-[16/10] overflow-hidden border border-border bg-surface-2">
      <Image src={image.src} alt={image.alt} fill sizes="(min-width: 1024px) 70vw, 100vw" className="object-cover" style={{ objectPosition: image.position ?? "top" }} />
    </div>
    <figcaption className="mt-3 flex items-center justify-between gap-4 border-t border-border pt-3 text-xs font-medium text-muted-foreground"><span>{image.label}</span><span className="tabular-nums">{index}</span></figcaption>
  </figure>;
}

function EditorialMobile({ image, index }: { image: ShowcaseImage; index: string }) {
  return <figure className="mx-auto w-full max-w-[290px]">
    <div className="overflow-hidden rounded-[22px] border-[5px] border-heading bg-heading">
      <div className="relative aspect-[390/844] overflow-hidden rounded-[15px] bg-background"><Image src={image.src} alt={image.alt} fill sizes="290px" className="object-cover object-top" /></div>
    </div>
    <figcaption className="mt-3 flex items-center justify-between gap-4 border-t border-border pt-3 text-xs font-medium text-muted-foreground"><span>{image.label}</span><span className="tabular-nums">{index}</span></figcaption>
  </figure>;
}

export function TemplateShowcase({ data, related, previewFallback }: {
  data: TemplateShowcaseData;
  related: RelatedShowcase[];
  previewFallback?: ReactNode;
}) {
  const firstGallery = data.gallery[0] ?? data.desktop;
  const secondGallery = data.gallery[1];
  const remaining = data.gallery.slice(2);
  const firstMobile = data.mobileGallery[0] ?? data.mobile;
  const otherMobile = data.mobileGallery.slice(1);
  const quoteHref = `/quote?template=${encodeURIComponent(data.slug)}`;

  return <div>
    <header className="pt-9 sm:pt-12">
      <Container>
        <Breadcrumbs items={[{ label: "Website mẫu", href: "/templates" }, { label: data.name, href: `/templates/${data.slug}` }]} />
        <div className="grid gap-8 pb-12 pt-12 sm:pb-16 sm:pt-16 lg:grid-cols-12 lg:gap-12 lg:pb-20">
          <div className="lg:col-span-7">
            <h1 className="max-w-[10ch] font-display text-[clamp(3.25rem,7.4vw,7.5rem)] font-semibold leading-[0.9] tracking-[-0.065em] text-heading">{data.name}</h1>
          </div>
          <div className="flex flex-col justify-end lg:col-span-5 lg:pb-1">
            <p className="max-w-[48ch] text-[1.0625rem] leading-[1.7] text-muted-foreground sm:text-xl">{data.summary}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              {data.demoUrl ? <a href={data.demoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover">Xem website demo <ArrowUpRight className="size-4" aria-hidden /></a> : <a href="#preview" className="inline-flex h-12 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover">Xem giao diện mẫu <ArrowDown className="size-4" aria-hidden /></a>}
              <Link href={quoteHref} className="inline-flex h-12 items-center gap-2 border-b border-heading text-sm font-semibold text-heading transition-colors hover:text-primary">Yêu cầu tư vấn <ArrowUpRight className="size-4" aria-hidden /></Link>
            </div>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-border py-5 text-sm sm:grid-cols-4 sm:py-6">
          <div><dt className="text-muted-foreground">Lĩnh vực</dt><dd className="mt-1 font-medium text-heading">{data.industry}</dd></div>
          <div><dt className="text-muted-foreground">Loại website</dt><dd className="mt-1 font-medium text-heading">{data.category}</dd></div>
          <div><dt className="text-muted-foreground">Trạng thái</dt><dd className="mt-1 font-medium text-heading">{data.status ?? "Website mẫu"}</dd></div>
          <div><dt className="text-muted-foreground">{data.price ? "Giá tham khảo" : "Bản xem trước"}</dt><dd className="mt-1 font-medium text-heading">{data.price ?? (data.demoUrl ? "Có website demo" : "Ảnh chụp thực tế")}</dd></div>
        </dl>
      </Container>
    </header>

    {data.desktop ? <ShowcasePreview name={data.name} desktop={data.desktop} mobile={data.mobile} fullDesktop={data.fullDesktop} fullMobile={data.fullMobile} /> : <section id="preview" aria-label="Xem trước website mẫu" className="scroll-mt-24 border-y border-border bg-surface py-12"><Container><p className="mb-5 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Bố cục dự kiến</p>{previewFallback}</Container></section>}

    {(firstGallery || firstMobile) && <section aria-labelledby="showcase-gallery-title" className="py-20 sm:py-28">
      <Container>
        <div className="grid gap-8 border-b border-border pb-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">01 / Giao diện</p><h2 id="showcase-gallery-title" className="mt-4 max-w-[16ch] font-display text-[clamp(2.4rem,4vw,4.75rem)] font-semibold leading-[1.05] tracking-[-0.045em] text-heading">Một trải nghiệm, nhiều góc nhìn.</h2></div>
          <p className="max-w-[48ch] text-base leading-relaxed text-muted-foreground lg:col-span-4 lg:col-start-9">Từ trang chủ đến nội dung bên trong, xem cách mẫu thể hiện trên màn hình lớn và điện thoại.</p>
        </div>

        <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:gap-8">
          {firstGallery && <EditorialImage image={firstGallery} index="01" className="lg:col-span-8" />}
          {firstMobile && <div className="flex items-center justify-center bg-surface px-7 py-10 lg:col-span-4"><EditorialMobile image={firstMobile} index="02" /></div>}
        </div>

        {secondGallery && <div className="mt-16 grid gap-8 lg:mt-24 lg:grid-cols-12 lg:items-end">
          <div className="max-w-sm lg:col-span-3 lg:pb-10"><span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Chi tiết</span><p className="mt-4 font-display text-2xl font-semibold leading-tight tracking-tight text-heading sm:text-3xl">Nội dung có chỗ để kể câu chuyện riêng.</p></div>
          <EditorialImage image={secondGallery} index="03" className="lg:col-span-9" />
        </div>}

        {(remaining.length > 0 || otherMobile.length > 0) && <div className="mt-16 grid gap-10 lg:mt-24 lg:grid-cols-12 lg:gap-8">
          {remaining.map((image, index) => <EditorialImage key={`${image.src}-${index}`} image={image} index={String(index + 4).padStart(2, "0")} className={index % 2 === 0 ? "lg:col-span-7" : "lg:col-span-5 lg:pt-20"} />)}
          {otherMobile.map((image, index) => <div key={`${image.src}-${index}`} className="flex items-center justify-center bg-surface px-8 py-10 lg:col-span-4"><EditorialMobile image={image} index={String(index + remaining.length + 4).padStart(2, "0")} /></div>)}
        </div>}
      </Container>
    </section>}

    <section aria-labelledby="showcase-features-title" className="border-y border-border bg-surface py-20 sm:py-28">
      <Container>
        <div className="grid gap-8 lg:grid-cols-12"><div className="lg:col-span-5"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">02 / Khả năng</p><h2 id="showcase-features-title" className="mt-4 max-w-[15ch] font-display text-[clamp(2.25rem,3.5vw,3.75rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-heading">Thiết kế để sử dụng. Linh hoạt để phát triển.</h2></div><p className="max-w-[46ch] self-end text-base leading-relaxed text-muted-foreground lg:col-span-5 lg:col-start-8">Xem những phần đã có trong bản mẫu và các nội dung có thể thay theo thương hiệu. Phạm vi triển khai cụ thể được thống nhất khi tư vấn.</p></div>
        <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-2 lg:gap-16">
          <div><h3 className="border-b border-heading pb-4 text-sm font-semibold uppercase tracking-[0.13em] text-heading">{data.featuresHeading ?? "Chức năng có sẵn"}</h3><ol>{data.features.map((feature, index) => <li key={feature} className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-border py-4 text-sm leading-relaxed sm:text-base"><span className="text-xs tabular-nums text-muted-foreground">{String(index + 1).padStart(2, "0")}</span><span className="text-heading">{feature}</span></li>)}</ol></div>
          <div><h3 className="border-b border-heading pb-4 text-sm font-semibold uppercase tracking-[0.13em] text-heading">Có thể tùy chỉnh</h3><ul>{data.customization.map((item) => <li key={item} className="flex gap-3 border-b border-border py-4 text-sm leading-relaxed sm:text-base"><Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden /><span className="text-heading">{item}</span></li>)}</ul>{data.pages && data.pages.length > 0 && <p className="mt-7 text-sm leading-relaxed text-muted-foreground"><span className="font-semibold text-heading">Trang trong mẫu:</span> {data.pages.join(" · ")}</p>}</div>
        </div>
      </Container>
    </section>

    <section aria-labelledby="showcase-scope-title" className="py-12 sm:py-16"><Container><div className="grid gap-5 border-t border-border pt-6 lg:grid-cols-12"><h2 id="showcase-scope-title" className="text-sm font-semibold text-heading lg:col-span-3">Về bản xem trước</h2><div className="max-w-[85ch] space-y-3 text-sm leading-relaxed text-muted-foreground lg:col-span-8"><p>{data.scope}</p>{data.source && <p>{data.source.note} <a href={data.source.url} target="_blank" rel="noopener noreferrer" className="font-medium text-heading underline underline-offset-4">Nguồn: {data.source.label} ↗</a></p>}</div></div></Container></section>

    {related.length > 0 && <section aria-labelledby="related-showcases-title" className="border-t border-border py-20 sm:py-24"><Container><div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Khám phá thêm</p><h2 id="related-showcases-title" className="mt-3 font-display text-[clamp(2rem,3vw,3.5rem)] font-semibold leading-tight tracking-[-0.04em] text-heading">Mẫu website liên quan</h2></div><Link href="/templates" className="inline-flex items-center gap-2 text-sm font-semibold text-heading hover:text-primary">Xem tất cả <ArrowRight className="size-4" aria-hidden /></Link></div><ul className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.slice(0, 3).map(item => <li key={item.slug}><Link href={`/templates/${item.slug}`} className="group block"><div className="relative aspect-[16/10] overflow-hidden border border-border bg-surface-2">{item.image && <Image src={item.image} alt={`Ảnh chụp mẫu ${item.name}`} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]" />}</div><p className="mt-4 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">{item.category}</p><div className="mt-1 flex items-center justify-between gap-3"><h3 className="font-display text-xl font-semibold text-heading group-hover:text-primary">{item.name}</h3><ArrowUpRight className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden /></div></Link></li>)}</ul></Container></section>}

    <section aria-labelledby="showcase-cta-title" className="bg-navy py-16 text-white sm:py-20"><Container><div className="grid gap-8 lg:grid-cols-12 lg:items-end"><div className="lg:col-span-8"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">Bắt đầu từ mẫu này</p><h2 id="showcase-cta-title" className="mt-4 max-w-[17ch] font-display text-[clamp(2.4rem,4vw,4.75rem)] font-semibold leading-[1.03] tracking-[-0.045em]">Một website mang dấu ấn của bạn.</h2><p className="mt-5 max-w-[54ch] text-base leading-relaxed text-white/70">Chia sẻ thương hiệu và nhu cầu của bạn để KDigital tư vấn cách tùy chỉnh {data.name}.</p></div><div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end"><Link href={quoteHref} className="inline-flex h-12 items-center gap-2 rounded-md bg-white px-5 text-sm font-semibold text-navy transition-colors hover:bg-white/90">Yêu cầu tư vấn <ArrowUpRight className="size-4" aria-hidden /></Link><Link href="/templates" className="inline-flex h-12 items-center gap-2 px-2 text-sm font-semibold text-white/80 hover:text-white">Xem mẫu khác <ArrowRight className="size-4" aria-hidden /></Link></div></div></Container></section>
  </div>;
}
