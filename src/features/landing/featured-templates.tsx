import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Container, SectionHeader } from "@/components/ui/section";
import { TemplateCard } from "@/features/templates/template-card";
import { getFeaturedTemplates, getTemplateFilters } from "@/server/content/templates";

/** Mẫu nổi bật (đánh dấu trong Admin), tối đa 6 mẫu. */
export async function FeaturedTemplates() {
  const [templates, filters] = await Promise.all([getFeaturedTemplates(6), getTemplateFilters()]);
  if (!templates.length) return null;
  return (
    <section aria-labelledby="templates-title" className="py-16 sm:py-24">
      <Container>
        <SectionHeader
          id="templates-title"
          title="Website mẫu cho từng lĩnh vực"
          lede="Tìm một hướng thể hiện phù hợp với thương hiệu, sản phẩm và khách hàng của bạn."
          action={
            <Link href="/templates" className="inline-flex items-center gap-1.5 text-sm font-semibold text-heading underline-offset-4 hover:underline">
              Xem tất cả {filters.total} mẫu <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        />
        <ul className="mt-10 grid grid-cols-1 gap-x-6 gap-y-14 sm:mt-14 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((t) => (
            <li key={t.id}>
              <TemplateCard template={t} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
