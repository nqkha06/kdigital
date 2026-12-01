import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { TemplateCard as TemplateCardData } from "@/server/content/queries";
import { formatVnd } from "@/lib/utils";
import { TemplatePreview } from "./template-preview";
import { showcase } from "@/features/demos/showcase";
import { Shot } from "@/features/landing/primitives";
import { demoHref } from "@/features/demos/showcase";

/** Thẻ website mẫu: dùng ảnh chụp đầu tiên nếu có, nếu chưa có thì vẽ sơ đồ bố cục. */
export function TemplateThumb({ template, className }: { template: Pick<TemplateCardData, "slug" | "layout" | "accent" | "images" | "name">; className?: string }) {
  const image = template.images[0];
  const shot = showcase[template.slug];
  if (!image && shot) {
    return (
      <div className={`overflow-hidden rounded-lg border border-border ${className ?? ""}`}>
        <Shot src={shot.image} alt={`Ảnh chụp website mẫu ${template.name}`} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" aspect="aspect-[4/3]" pageHeight={shot.height} />
      </div>
    );
  }
  if (image) {
    return (
      <div className={`relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-surface-2 ${className ?? ""}`}>
        <Image src={image.url} alt={image.alt || template.name} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover object-top" />
      </div>
    );
  }
  return <TemplatePreview layout={template.layout} accent={template.accent} className={className} />;
}

export function TemplateCard({ template, headingLevel = "h3", showPrice = false }: { template: TemplateCardData; headingLevel?: "h2" | "h3"; showPrice?: boolean }) {
  const Heading = headingLevel;
  const demo = demoHref(template);
  return (
    <article className="group block">
      <Link href={`/templates/${template.slug}`} className="block">
      <TemplateThumb
        template={template}
        className="transition-[border-color,box-shadow] duration-200 group-hover:border-border-strong group-hover:shadow-soft"
      />
      <Badge className="mt-4 bg-surface text-muted-foreground">{template.category.name}</Badge>
      <Heading className="mt-3 font-semibold text-heading group-hover:text-primary">{template.name}</Heading>
      </Link>
      <p className="mt-1 text-sm text-muted-foreground">{template.industry}</p>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{template.summary}</p>
      {showPrice && (
        <p className="mt-3 text-sm font-medium text-heading">
          {template.priceFrom !== null ? `Giá triển khai tham khảo từ ${formatVnd(template.priceFrom)}` : "Báo giá theo yêu cầu"}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3 text-sm font-semibold">
        <Link href={`/quote?template=${template.slug}`} className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-primary-foreground transition-colors hover:bg-primary-hover">Chọn mẫu này</Link>
        {demo && <a href={demo} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center text-primary hover:underline">Xem website mẫu</a>}
      </div>
    </article>
  );
}
