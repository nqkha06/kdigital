import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { upcomingTemplates, type UpcomingTemplate } from "@/content/upcoming-templates";
import { demoHref, showcase } from "@/features/demos/showcase";
import { getTemplates, type TemplateCard } from "@/server/content/queries";
import { BrowserFrame, LpContainer, LpHeading, Shot } from "./primitives";
import { formatVnd } from "@/lib/utils";

type FeaturedTemplate = { template: TemplateCard; demo: string };

function TemplateImage({ template }: { template: TemplateCard }) {
  const screenshot = showcase[template.slug];
  if (screenshot) {
    return <Shot src={screenshot.image} alt={`Ảnh chụp mẫu website ${template.name}`} sizes="(min-width: 1024px) 560px, (min-width: 640px) 46vw, 92vw" aspect="aspect-[16/10]" scrollable={false} />;
  }
  const image = template.images[0];
  return image ? (
    <div className="relative aspect-[16/10] overflow-hidden bg-surface-2">
      <Image src={image.url} alt={image.alt || `Ảnh chụp mẫu website ${template.name}`} fill sizes="(min-width: 1024px) 560px, (min-width: 640px) 46vw, 92vw" className="object-cover object-top" />
    </div>
  ) : null;
}

function TemplateCardView({ template, demo }: FeaturedTemplate) {
  const external = /^https?:/i.test(demo);
  const externalProps = external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const address = external ? demo.replace(/^https?:\/\//, "") : `kdigital.vn${demo}`;

  return (
    <li className="min-w-0 overflow-hidden rounded-[20px] border border-border bg-background">
      <Link href={demo} {...externalProps} aria-label={`Xem bản demo ${template.name}`} className="group block p-3 sm:p-4">
        <BrowserFrame address={address} className="transition-colors group-hover:border-primary/40">
          <TemplateImage template={template} />
        </BrowserFrame>
      </Link>
      <div className="px-5 pb-6 pt-2 sm:px-6">
        <p className="text-sm font-medium text-primary">{(template.industry || template.category.name).replaceAll("&", "và").replace("SaaS", "phần mềm")}</p>
        <h3 className="mt-2 font-display text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] text-heading sm:text-[1.75rem]">{template.name}</h3>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">{template.summary.replace(/\bform\b/gi, "biểu mẫu")}</p>
        <p className="mt-3 text-sm font-semibold text-heading">{template.priceFrom === null ? "Báo giá theo yêu cầu" : `Giá tham khảo từ ${formatVnd(template.priceFrom)}`}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-semibold">
          <Link href={demo} {...externalProps} className="inline-flex items-center gap-1 text-primary hover:underline">
            Xem bản mẫu <ArrowUpRight className="size-4" aria-hidden />
          </Link>
          <Link href={`/quote?template=${encodeURIComponent(template.slug)}`} className="inline-flex items-center gap-1 text-heading hover:text-primary">
            Chọn mẫu này <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </li>
  );
}

function UpcomingCard({ template }: { template: UpcomingTemplate }) {
  const href = `/templates/${template.slug}`;
  return (
    <li className="min-w-0 overflow-hidden rounded-[20px] border border-border bg-background">
      <Link href={href} aria-label={`Xem mẫu website ${template.name}`} className="group block p-3 sm:p-4">
        <BrowserFrame address={`kdigital.vn${href}`} className="transition-colors group-hover:border-primary/40">
          <div className="relative aspect-[16/10] overflow-hidden bg-surface-2">
            <Image src={template.screenshots.homeDesktop} alt={`Ảnh chụp mẫu website ${template.name}`} fill sizes="(min-width: 1024px) 560px, (min-width: 640px) 46vw, 92vw" className="object-cover object-top" />
          </div>
        </BrowserFrame>
      </Link>
      <div className="px-5 pb-6 pt-2 sm:px-6">
        <p className="text-sm font-medium text-primary">{template.category.name} · {template.status}</p>
        <h3 className="mt-2 font-display text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] text-heading sm:text-[1.75rem]">{template.name}</h3>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">{template.summary}</p>
        <Link href={href} className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          Xem chi tiết mẫu <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </li>
  );
}

export async function TemplateShowcase() {
  const templates = await getTemplates();
  const eligible: FeaturedTemplate[] = templates.flatMap((template) => {
    const demo = demoHref(template);
    return demo && (showcase[template.slug] || template.images[0]) ? [{ template, demo }] : [];
  });
  const featured = [...eligible.filter(({ template }) => template.featured), ...eligible.filter(({ template }) => !template.featured)].slice(0, Math.max(0, 6 - upcomingTemplates.length));

  return (
    <section aria-labelledby="templates-title" className="bg-surface py-20 sm:py-28">
      <LpContainer>
        <div className="grid items-end gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:gap-16">
          <LpHeading id="templates-title" className="max-w-[15ch]">Website mẫu cho từng lĩnh vực</LpHeading>
          <div>
            <p className="max-w-[62ch] leading-relaxed text-muted-foreground">
              Tìm một hướng thể hiện phù hợp với thương hiệu, sản phẩm và khách hàng của bạn.
            </p>
            <Link href="/templates" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              Khám phá kho mẫu <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>

        <ul className="mt-10 grid min-w-0 gap-5 sm:mt-12 sm:grid-cols-2 lg:gap-6">
          {upcomingTemplates.map((template) => <UpcomingCard key={template.slug} template={template} />)}
          {featured.map(({ template, demo }) => <TemplateCardView key={template.id} template={template} demo={demo} />)}
        </ul>
        <p className="mt-6 text-xs text-muted-foreground">Đây là website mẫu để tham khảo; mục <Link href="/projects" className="font-medium underline underline-offset-2 hover:text-heading">Dự án</Link> dành cho những công việc thực tế được phép công bố.</p>
      </LpContainer>
    </section>
  );
}
