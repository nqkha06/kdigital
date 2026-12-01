import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container, SectionHeader } from "@/components/ui/section";
import { templatePriceLabel } from "@/features/templates/price";
import { getTemplatePriceList } from "@/server/content/templates";

/** Bảng giá triển khai theo từng mẫu (database) và lựa chọn thiết kế riêng. */
export async function Pricing() {
  const templates = await getTemplatePriceList();
  return (
    <section aria-labelledby="pricing-title" className="border-y border-border bg-surface py-16 sm:py-24">
      <Container>
        <SectionHeader
          id="pricing-title"
          title="Giá rõ trước khi bắt đầu"
          lede="Mỗi mẫu có mức giá triển khai tham khảo cho phạm vi tùy chỉnh tiêu chuẩn. Báo giá chính thức chốt sau khi thống nhất nội dung và chức năng."
        />
        <div className="mt-10 grid gap-10 sm:mt-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-8">
            <h3 className="text-sm font-semibold text-heading">Website theo mẫu</h3>
            {templates.length ? (
              <table className="mt-3 w-full text-left text-[0.9375rem]">
                <caption className="sr-only">Giá triển khai tham khảo theo website mẫu</caption>
                <thead className="sr-only">
                  <tr><th scope="col">Mẫu</th><th scope="col">Loại</th><th scope="col">Giá</th></tr>
                </thead>
                <tbody className="border-t border-heading">
                  {templates.map((t) => (
                    <tr key={t.id} className="border-b border-border">
                      <th scope="row" className="py-4 pr-4 font-semibold">
                        <Link href={`/templates/${t.slug}`} className="text-heading underline-offset-4 hover:underline">{t.name}</Link>
                      </th>
                      <td className="hidden py-4 pr-4 text-muted-foreground sm:table-cell">{t.category.name}</td>
                      <td className="py-4 text-right font-semibold tabular-nums text-heading">{templatePriceLabel(t.priceFrom)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-3 border-t border-heading pt-4 text-muted-foreground">Chưa có mẫu nào được xuất bản.</p>
            )}
            <p className="mt-4 text-sm text-muted-foreground">Chưa gồm tên miền, lưu trữ, bảo trì và chức năng bổ sung ngoài phạm vi mẫu.</p>
          </div>
          <div className="flex flex-col justify-between gap-6 border-t border-heading pt-6 lg:col-span-4 lg:border-l lg:border-t-0 lg:border-border lg:pl-10 lg:pt-0">
            <div>
              <h3 className="text-sm font-semibold text-heading">Thiết kế theo yêu cầu</h3>
              <p className="mt-3 font-display text-2xl font-semibold tracking-[-0.02em] text-heading">Báo giá theo phạm vi</p>
              <p className="mt-3 leading-relaxed text-muted-foreground">Khi cần giao diện riêng hoặc chức năng nghiệp vụ, KDigital đề xuất phạm vi, tiến độ và chi phí sau khi trao đổi.</p>
            </div>
            <Button asChild variant="dark" className="self-start">
              <Link href="/quote">Trao đổi nhu cầu <ArrowRight aria-hidden /></Link>
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
