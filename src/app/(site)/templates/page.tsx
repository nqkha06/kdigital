import Link from "next/link";
import type { Metadata } from "next";
import { ArrowDownRight } from "lucide-react";

import { Container, Section } from "@/components/ui/section";
import { CtaBand } from "@/components/marketing/cta-band";
import { Breadcrumbs } from "@/components/marketing/page-header";
import { getTemplateCategoriesInUse, getTemplates } from "@/server/content/queries";
import { TemplateBrowser } from "@/features/templates/template-browser";

export const metadata: Metadata = {
  title: "Website mẫu",
  description: "Kho website mẫu do KDigital thiết kế theo ngành: doanh nghiệp, bán hàng, dịch vụ, landing page. Chọn mẫu và tuỳ chỉnh theo thương hiệu.",
  alternates: { canonical: "/templates" },
  openGraph: { title: "Website mẫu | KDigital", description: "Xem ảnh chụp, bản demo và giá triển khai tham khảo của các mẫu website KDigital." },
};

export default async function TemplatesPage() {
  const [templates, categories] = await Promise.all([getTemplates(), getTemplateCategoriesInUse()]);
  return (
    <>
      <header className="border-b border-border bg-[#f7f7f4] dark:bg-background">
        <Container className="min-w-0 pb-10 pt-10 sm:pb-12 sm:pt-14 lg:pb-14 lg:pt-12">
          <Breadcrumbs items={[{ label: "Website mẫu", href: "/templates" }]} />
          <div className="mt-8 grid min-w-0 gap-7 lg:mt-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.7fr)] lg:items-start lg:gap-12">
            <h1 className="min-w-0 font-display text-[clamp(2.75rem,5.6vw,5.75rem)] font-semibold leading-[0.99] tracking-[-0.055em] text-heading">
              <span className="block">Website mẫu</span>
              <span className="block text-primary">theo ngành.</span>
            </h1>
            <div className="max-w-[34rem] pb-1 lg:max-w-none lg:pb-2">
              <p className="text-base leading-[1.75] text-muted-foreground sm:text-lg">
                Xem ảnh chụp và bản demo của từng mẫu. Chọn giao diện phù hợp, sau đó gửi yêu cầu để KDigital tư vấn phạm vi tùy chỉnh và chi phí triển khai.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-5">
                <a
                  href="#template-collection"
                  className="inline-flex min-h-14 items-center justify-center gap-7 rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  Khám phá website mẫu <ArrowDownRight className="size-5" aria-hidden />
                </a>
                <Link href="/quote" className="text-[15px] font-medium text-heading underline underline-offset-8 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
                  Nhận báo giá
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </header>
      <Section id="template-collection" className="scroll-mt-20 pt-12 sm:pt-16">
        <Container>
          <TemplateBrowser templates={templates} categories={categories} />
          <p className="mt-16 max-w-[70ch] text-[0.8125rem] leading-relaxed text-muted-foreground">
            Đây là các mẫu giao diện để tham khảo, không phải hồ sơ dự án khách hàng. Mỗi trang chi tiết ghi rõ nguồn ảnh,
            nội dung minh hoạ và trạng thái của mẫu.
          </p>
        </Container>
      </Section>
      <CtaBand
        title="Chưa thấy mẫu phù hợp ngành của bạn?"
        body="Chúng tôi thiết kế giao diện riêng dựa trên thương hiệu và khách hàng mục tiêu của bạn."
        primary={{ label: "Yêu cầu thiết kế riêng", href: "/quote" }}
        secondary={{ label: "Nhận tư vấn", href: "/contact" }}
      />
    </>
  );
}
