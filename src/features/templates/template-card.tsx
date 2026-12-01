import Image from "next/image";
import Link from "next/link";
import { ImageOff } from "lucide-react";

import type { TemplateCardData } from "@/server/content/templates";
import { cn } from "@/lib/utils";
import { BrowserFrame, PhoneFrame } from "./frames";
import { templatePriceLabel } from "./price";

/**
 * Ảnh đại diện của mẫu đặt trên "stage": ảnh desktop trong khung trình duyệt,
 * ảnh mobile (nếu có) nổi ở góc phải. Không có ảnh thì hiện ô trống có ghi chú — không vẽ ảnh giả.
 */
export function TemplateCover({
  template,
  sizes,
  priority = false,
  showPhone = true,
  className,
}: {
  template: Pick<TemplateCardData, "name" | "cover" | "coverMobile">;
  sizes: string;
  priority?: boolean;
  showPhone?: boolean;
  className?: string;
}) {
  const { cover, coverMobile } = template;
  return (
    <div className={cn("relative overflow-hidden rounded-lg bg-stage px-[6%] pt-[6%]", className)}>
      {cover ? (
        <BrowserFrame className="rounded-b-none border-b-0">
          <div className="relative aspect-[16/10] bg-surface-2">
            <Image src={cover.url} alt={cover.alt} fill sizes={sizes} priority={priority} className="object-cover object-top" />
          </div>
        </BrowserFrame>
      ) : (
        <div className="flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-t-lg border border-b-0 border-dashed border-border-strong text-sm text-muted-foreground">
          <ImageOff className="size-5" aria-hidden />
          Chưa có ảnh chụp
        </div>
      )}
      {showPhone && cover && coverMobile && (
        <PhoneFrame className="absolute bottom-[-12%] right-[5%] w-[22%] border-[3px] sm:border-4">
          <div className="relative aspect-[390/844]">
            <Image src={coverMobile.url} alt={coverMobile.alt} fill sizes="120px" className="object-cover object-top" />
          </div>
        </PhoneFrame>
      )}
    </div>
  );
}

export function TemplateCard({ template, headingLevel = "h3", priority = false }: { template: TemplateCardData; headingLevel?: "h2" | "h3"; priority?: boolean }) {
  const Heading = headingLevel;
  return (
    <article className="group relative flex min-w-0 flex-col">
      <TemplateCover
        template={template}
        priority={priority}
        sizes="(min-width: 1280px) 400px, (min-width: 640px) 46vw, 92vw"
        className="transition-[background-color] duration-300 group-hover:bg-[color-mix(in_oklab,var(--stage)_80%,var(--primary)_8%)]"
      />
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Heading className="font-display text-xl font-semibold tracking-[-0.02em] text-heading">
            <Link href={`/templates/${template.slug}`} className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring">
              {template.name}
            </Link>
          </Heading>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {template.category.name} · {template.industry}
          </p>
        </div>
        <p className="max-w-[45%] shrink-0 pt-1 text-right text-sm font-semibold text-heading">{templatePriceLabel(template.priceFrom)}</p>
      </div>
    </article>
  );
}
