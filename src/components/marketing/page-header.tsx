import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { siteConfig } from "@/config/site";
import { Container } from "@/components/ui/section";
import { JsonLd } from "./json-ld";

export interface Crumb {
  label: string;
  href: string;
}

/** Breadcrumb hiển thị + JSON-LD BreadcrumbList. Mục cuối là trang hiện tại. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const all = [{ label: "Trang chủ", href: "/" }, ...items];
  return (
    <>
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-[0.8125rem] text-muted-foreground">
          {all.map((c, i) => {
            const last = i === all.length - 1;
            return (
              <li key={c.href} className="flex items-center gap-1.5">
                {last ? (
                  <span aria-current="page" className="text-heading">
                    {c.label}
                  </span>
                ) : (
                  <>
                    <Link href={c.href} className="hover:text-heading">
                      {c.label}
                    </Link>
                    <ChevronRight className="size-3.5" aria-hidden />
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: all.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.label,
            item: new URL(c.href, siteConfig.url).toString(),
          })),
        }}
      />
    </>
  );
}

/**
 * Đầu trang con, cùng ngôn ngữ với hero landing và trang /templates: nền #f7f7f4, tiêu đề font display lớn căn trái,
 * đoạn dẫn + hành động ở cột phải (màn lớn). Phần nhấn <Hl> trong tiêu đề chỉ đổi màu, không vẽ vệt gạch.
 */
export function PageHeader({
  crumbs,
  title,
  lede,
  actions,
  aside,
  icon,
}: {
  icon?: React.ReactNode;
  crumbs: Crumb[];
  title: React.ReactNode;
  lede?: React.ReactNode;
  actions?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  const heading = (
    <h1 className="min-w-0 font-display text-[clamp(2.5rem,4.6vw,4.75rem)] font-semibold leading-[1.02] tracking-[-0.05em] text-heading text-balance kd-hl-plain">
      {title}
    </h1>
  );
  const ledeBlock = lede && <p className="text-base leading-[1.75] text-muted-foreground sm:text-lg">{lede}</p>;
  const actionsBlock = actions && <div className="mt-6 flex flex-wrap items-center gap-3 [&_a]:rounded-full [&_button]:rounded-full">{actions}</div>;

  return (
    <header className="border-b border-border bg-[#f7f7f4] dark:bg-background">
      <Container className="min-w-0 pb-10 pt-10 sm:pb-12 sm:pt-14 lg:pb-14 lg:pt-12">
        <Breadcrumbs items={crumbs} />
        {aside ? (
          <div className="mt-8 grid min-w-0 gap-10 lg:mt-10 lg:grid-cols-12 lg:items-end lg:gap-12">
            <div className="min-w-0 lg:col-span-7">
              {icon && <div className="mb-6">{icon}</div>}
              {heading}
              {ledeBlock && <div className="mt-6 max-w-[40rem]">{ledeBlock}</div>}
              {actionsBlock}
            </div>
            <div className="min-w-0 lg:col-span-5">{aside}</div>
          </div>
        ) : (
          <div className="mt-8 grid min-w-0 gap-7 lg:mt-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.7fr)] lg:items-start lg:gap-12">
            <div className="min-w-0">
              {icon && <div className="mb-6">{icon}</div>}
              {heading}
            </div>
            {(ledeBlock || actionsBlock) && (
              <div className="max-w-[34rem] pb-1 lg:max-w-none lg:pb-2">
                {ledeBlock}
                {actionsBlock}
              </div>
            )}
          </div>
        )}
      </Container>
    </header>
  );
}
