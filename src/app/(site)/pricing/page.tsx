import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Hl } from "@/components/ui/highlight";
import { Button } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/section";
import { CtaBand } from "@/components/marketing/cta-band";
import { PageHeader } from "@/components/marketing/page-header";
import { getOptionalFeatures } from "@/server/content/queries";
import { getTemplatePriceList } from "@/server/content/templates";
import { formatVnd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Bảng giá thiết kế website",
  description: "Tham khảo giá triển khai website theo mẫu tại KDigital. Thiết kế riêng, chức năng bổ sung, hosting và bảo trì được báo giá theo phạm vi.",
  alternates: { canonical: "/pricing" },
  openGraph: { title: "Bảng giá thiết kế website | KDigital", description: "Giá triển khai website theo mẫu và cách tính các chi phí bổ sung." },
};

export default async function PricingPage() {
  const [templates, features] = await Promise.all([getTemplatePriceList(), getOptionalFeatures()]);
  return <>
    <PageHeader crumbs={[{ label: "Bảng giá", href: "/pricing" }]} title={<>Bảng giá <Hl>thiết kế website</Hl></>} lede="Chọn mẫu website để có mức giá triển khai tham khảo. Báo giá chính thức phụ thuộc nội dung, mức độ tùy chỉnh và chức năng cần sử dụng." actions={<Button asChild size="lg"><Link href="/templates">Xem mẫu website</Link></Button>} />
    <Section>
      <Container>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
          <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
            <h2 className="text-h3 font-semibold text-heading">Website theo mẫu</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">Giá khởi điểm áp dụng cho bố cục và phạm vi tùy chỉnh được nêu tại từng mẫu. KDigital sẽ xác nhận số lượng nội dung, chức năng và chi phí vận hành trước khi gửi báo giá.</p>
            {templates.length ? <ul className="mt-7 divide-y divide-border border-y border-border">{templates.map((template) => <li key={template.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div><Link href={`/templates/${template.slug}`} className="font-semibold text-heading hover:text-primary">{template.name}</Link><p className="mt-1 text-sm text-muted-foreground">{template.category.name} · {template.industry}</p></div>
              <span className="font-semibold text-heading">{template.priceFrom === null ? "Báo giá riêng" : `Từ ${formatVnd(template.priceFrom)}`}</span>
            </li>)}</ul> : <p className="mt-7 text-muted-foreground">Các mẫu website đang được cập nhật.</p>}
            <p className="mt-5 text-sm text-muted-foreground">{templates.some((template) => template.priceStatus === "PROPOSED") ? "Một số mức giá đang ở trạng thái đề xuất. " : ""}Giá trên trang chỉ dùng để tham khảo trước khi xác nhận phạm vi.</p>
            <Button asChild className="mt-6"><Link href="/templates">Xem mẫu và chọn triển khai <ArrowRight aria-hidden /></Link></Button>
          </div>
          <div className="rounded-xl border border-border bg-background p-6 sm:p-8">
            <h2 className="text-h3 font-semibold text-heading">Thiết kế theo yêu cầu</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">Phù hợp khi bạn cần giao diện riêng, quy trình đặt hàng đặc thù hoặc ứng dụng web. Chi phí được xác định sau khi làm rõ số trang, chức năng và cách vận hành.</p>
            <p className="mt-6 font-semibold text-heading">Liên hệ báo giá</p>
            <Button asChild variant="secondary" className="mt-6"><Link href="/quote">Mô tả nhu cầu thiết kế <ArrowRight aria-hidden /></Link></Button>
          </div>
        </div>
      </Container>
    </Section>
    <Section tone="surface" aria-labelledby="extras-title">
      <Container>
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 id="extras-title" className="text-h3 font-semibold text-heading">Tính năng bổ sung</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">Bạn có thể chọn thêm trong form báo giá. Các chức năng phụ thuộc hệ thống bên ngoài hoặc quy trình riêng cần được tư vấn trước khi chốt chi phí.</p>
            <ul className="mt-6 divide-y divide-border border-y border-border">{features.map((feature) => <li key={feature.key} className="flex justify-between gap-4 py-3 text-sm"><span>{feature.name}</span><span className="shrink-0 font-medium">{feature.priceType === "QUOTE" || feature.price === null ? "Báo giá riêng" : `${feature.priceType === "FROM" ? "Từ " : ""}${formatVnd(feature.price)}`}</span></li>)}</ul>
          </div>
          <div>
            <h2 className="text-h3 font-semibold text-heading">Chi phí cần xác định riêng</h2>
            <ul className="mt-6 space-y-4">{["Tên miền và hosting/máy chủ, nếu khách hàng cần KDigital hỗ trợ.", "Bảo trì sau bàn giao, theo quy mô và công việc thực tế.", "Nội dung, hình ảnh, dịch thuật và dịch vụ bên thứ ba.", "Mã nguồn website và quyền sử dụng theo thỏa thuận cụ thể."].map((item) => <li key={item} className="flex gap-3"><Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden />{item}</li>)}</ul>
            <p className="mt-6 text-sm leading-relaxed text-muted-foreground">Báo giá sẽ ghi rõ khoản nào đã bao gồm, khoản nào phát sinh và chi phí duy trì định kỳ nếu có. Giá trên trang chưa được xác nhận về VAT.</p>
          </div>
        </div>
      </Container>
    </Section>
    <CtaBand title="Bạn cần báo giá cho website của mình?" body="Chọn một mẫu có sẵn hoặc gửi yêu cầu thiết kế riêng để KDigital tư vấn phạm vi triển khai." primary={{ label: "Yêu cầu báo giá", href: "/quote" }} secondary={{ label: "Xem mẫu website", href: "/templates" }} />
  </>;
}
