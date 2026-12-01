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
 * Đầu trang con dùng chung: breadcrumb, tiêu đề display căn trái, đoạn dẫn và hành động bên dưới
 * (hoặc cột phụ `aside` bên phải ở màn lớn). Phần nhấn <Hl> trong tiêu đề chỉ đổi màu.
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
  return (
    <header className="border-b border-border">
      <Container className="min-w-0 pb-10 pt-8 sm:pb-14 sm:pt-10">
        <Breadcrumbs items={crumbs} />
        <div className={aside ? "mt-8 grid min-w-0 gap-10 lg:grid-cols-12 lg:items-end lg:gap-12" : "mt-8"}>
          <div className={aside ? "min-w-0 lg:col-span-7" : "min-w-0"}>
            {icon && <div className="mb-6">{icon}</div>}
            <h1 className="kd-hl-plain max-w-[22ch] font-display text-display font-semibold text-heading">{title}</h1>
            {lede && <p className="mt-5 max-w-[60ch] text-lede text-muted-foreground">{lede}</p>}
            {actions && <div className="mt-7 flex flex-wrap items-center gap-3">{actions}</div>}
          </div>
          {aside && <div className="min-w-0 lg:col-span-5">{aside}</div>}
        </div>
      </Container>
    </header>
  );
}
