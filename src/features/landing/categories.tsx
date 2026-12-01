import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Container, SectionHeader } from "@/components/ui/section";
import { catalogHref } from "@/features/templates/catalog-href";
import { getTemplateFilters, getTemplatePriceList } from "@/server/content/templates";

/** Chỉ mục loại website: mỗi dòng một danh mục kèm số mẫu và tên các mẫu trong đó (dữ liệu từ database). */
export async function TemplateCategories() {
  const [filters, list] = await Promise.all([getTemplateFilters(), getTemplatePriceList()]);
  if (filters.categories.length === 0) return null;

  return (
    <section aria-labelledby="categories-title" className="border-t border-border py-16 sm:py-24">
      <Container>
        <SectionHeader
          id="categories-title"
          title="Chọn theo loại website"
          lede="Mỗi loại website có bố cục và chức năng riêng. Mở một nhóm để xem các mẫu thuộc nhóm đó."
        />
        <ul className="mt-10 border-t border-heading sm:mt-14">
          {filters.categories.map((c) => {
            const names = list.filter((t) => t.category.name === c.name).map((t) => t.name);
            return (
              <li key={c.slug} className="border-b border-border">
                <Link href={catalogHref({ category: c.slug })} className="group grid gap-2 py-6 sm:grid-cols-12 sm:items-baseline sm:gap-6 sm:py-8">
                  <span className="font-display text-[clamp(1.75rem,1.2rem+2vw,2.75rem)] font-semibold leading-tight tracking-[-0.035em] text-heading transition-colors group-hover:text-primary sm:col-span-5">
                    {c.name}
                  </span>
                  <span className="text-sm text-muted-foreground sm:col-span-5">{names.join(" · ")}</span>
                  <span className="flex items-center justify-between gap-3 text-sm font-semibold text-heading sm:col-span-2 sm:justify-end">
                    <span className="tabular-nums">{c.count} mẫu</span>
                    <ArrowUpRight className="size-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
