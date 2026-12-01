import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatVnd } from "@/lib/utils";
import { getTemplates } from "@/server/content/queries";
import { LpContainer, LpHeading } from "./primitives";

export async function Pricing() {
  const templates = await getTemplates();
  return <section aria-labelledby="pricing-title" className="border-t border-border bg-background py-20 sm:py-28">
    <LpContainer>
      <div className="grid items-end gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:gap-16">
        <LpHeading id="pricing-title">Tham khảo chi phí</LpHeading>
        <p className="max-w-[62ch] leading-relaxed text-muted-foreground">Xem mức giá khởi điểm theo từng mẫu. Báo giá cuối cùng phụ thuộc vào nội dung và phạm vi bạn chọn.</p>
      </div>
      <div className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
        <div className="rounded-[20px] border border-border bg-surface p-6 sm:p-8">
          <h3 className="text-xl font-semibold text-heading">Website theo mẫu</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Bắt đầu từ một mẫu phù hợp và điều chỉnh theo thương hiệu của bạn.</p>
          <ul className="mt-5 divide-y divide-border">{templates.map((template) => <li key={template.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><Link href={`/templates/${template.slug}`} className="font-medium text-heading hover:text-primary">{template.name}</Link><span>{template.priceFrom === null ? "Báo giá riêng" : `Từ ${formatVnd(template.priceFrom)}`}</span></li>)}</ul>
          <Link href="/templates" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-primary hover:underline">Xem mẫu website <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <div className="rounded-[20px] border border-border bg-background p-6 sm:p-8">
          <h3 className="text-xl font-semibold text-heading">Thiết kế theo yêu cầu</h3>
          <p className="mt-2 leading-relaxed text-muted-foreground">Khi bạn cần trải nghiệm hoặc chức năng riêng, hãy chia sẻ mục tiêu để nhận báo giá phù hợp.</p>
          <p className="mt-6 font-semibold text-heading">Báo giá theo yêu cầu</p>
          <Link href="/quote" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-primary hover:underline">Trao đổi nhu cầu <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
      </div>
      <p className="mt-5 text-sm text-muted-foreground">Giá tham khảo chưa bao gồm lưu trữ website, tên miền, bảo trì hoặc chức năng bổ sung nếu các hạng mục này chưa được ghi trong phạm vi mẫu.</p>
    </LpContainer>
  </section>;
}
