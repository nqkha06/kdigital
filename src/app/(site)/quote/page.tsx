import type { Metadata } from "next";
import { Hl } from "@/components/ui/highlight";
import { Container, Section } from "@/components/ui/section";
import { PageHeader } from "@/components/marketing/page-header";
import { QuoteForm } from "@/features/leads/quote-form";
import { db } from "@/server/db";
import { skipDb } from "@/server/content/queries";

export const metadata: Metadata = {
  title: "Yêu cầu báo giá thiết kế website",
  description: "Chọn mẫu website hoặc mô tả nhu cầu thiết kế riêng. KDigital tư vấn phạm vi và gửi báo giá triển khai chi tiết.",
  alternates: { canonical: "/quote" },
  openGraph: { title: "Yêu cầu báo giá thiết kế website | KDigital", description: "Chọn mẫu website hoặc gửi yêu cầu thiết kế riêng để nhận báo giá theo phạm vi." },
};

export default async function QuotePage({ searchParams }: { searchParams: Promise<{ template?: string; service?: string }> }) {
  const { template, service } = await searchParams;
  const [templates, features, selectedService] = skipDb() ? [[], [], null] : await Promise.all([
    db.template.findMany({ where: { isPublished: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, slug: true, name: true, priceFrom: true, priceStatus: true } }),
    db.optionalFeature.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { key: true, name: true, description: true, priceType: true, price: true, priceStatus: true } }),
    service ? db.service.findFirst({ where: { slug: service, isPublished: true }, select: { slug: true, name: true } }) : Promise.resolve(null),
  ]);
  return <>
    <PageHeader crumbs={[{ label: "Yêu cầu báo giá", href: "/quote" }]} title={<>Yêu cầu <Hl>báo giá</Hl></>} lede="Chọn mẫu website phù hợp hoặc mô tả nhu cầu thiết kế riêng. Giá hiển thị là mức tham khảo; KDigital sẽ xác nhận phạm vi trước khi báo giá chính thức." />
    <Section className="pt-14 sm:pt-16"><Container><QuoteForm templates={templates} features={features} initialTemplate={templates.some((item) => item.slug === template) ? template : undefined} initialService={selectedService ?? undefined} /></Container></Section>
  </>;
}
