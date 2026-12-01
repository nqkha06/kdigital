import { Hl } from "@/components/ui/highlight";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container, Section, SectionHeader } from "@/components/ui/section";
import { CtaBand } from "@/components/marketing/cta-band";
import { PageHeader } from "@/components/marketing/page-header";
import { getServices } from "@/server/content/queries";
import { ServiceIcon } from "@/lib/service-icons";
import { ProcessList } from "@/components/marketing/process-list";
import { tones } from "@/lib/tones";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dịch vụ",
  description:
    "Thiết kế website doanh nghiệp, landing page, website bán hàng, phát triển ứng dụng web theo yêu cầu và bảo trì website.",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  const services = await getServices();
  return (
    <>
      <PageHeader
        crumbs={[{ label: "Dịch vụ", href: "/services" }]}
        title={<>Dịch vụ thiết kế và <Hl>phát triển web</Hl></>}
        lede="Bạn có thể chọn website theo mẫu có sẵn hoặc gửi yêu cầu thiết kế riêng. KDigital sẽ trao đổi phạm vi, chức năng và chi phí trước khi triển khai."
        actions={
          <>
            <Button asChild size="lg">
              <Link href="/templates">Xem mẫu website</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/contact">Nhận tư vấn</Link>
            </Button>
          </>
        }
      />

      <Section>
        <Container>
          <div className="mb-8 rounded-xl border border-primary/25 bg-primary-soft p-7 sm:p-9">
            <h2 className="text-h3 font-semibold text-heading">Website theo mẫu</h2>
            <p className="mt-2 max-w-[65ch] leading-relaxed text-muted-foreground">Xem demo và giá triển khai tham khảo của các giao diện đã có. KDigital tùy chỉnh nội dung và thương hiệu theo phạm vi được báo giá.</p>
            <Link href="/templates" className="mt-4 inline-block font-semibold text-primary hover:underline">Chọn mẫu website</Link>
          </div>
          <ul className="grid gap-6 md:grid-cols-2">
            {services.map((s) => (
              <li key={s.slug}>
                <Link
                  href={`/services/${s.slug}`}
                  className={cn("group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface p-7 transition-colors", tones[s.tone].ring)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className={cn("inline-flex size-12 items-center justify-center rounded-lg", tones[s.tone].soft, tones[s.tone].fg)}>
                      <ServiceIcon name={s.icon} className="size-5" />
                    </span>
                    <ArrowUpRight className="size-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
                  </div>
                  <span aria-hidden className={cn("absolute inset-x-0 top-0 h-1", tones[s.tone].bar)} />
                  <h2 className="mt-6 text-h3 font-semibold">{s.name}</h2>
                  <p className="mt-3 flex-1 leading-relaxed text-muted-foreground">{s.description}</p>
                  <p className="mt-6 text-sm text-foreground">{s.deliverables.join(", ")}</p>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-sm text-muted-foreground">Bạn cần dịch vụ Traffic User? <Link href="/traffic" className="font-medium text-primary hover:underline">Xem thông tin riêng</Link>.</p>
        </Container>
      </Section>

      <Section tone="tint" aria-labelledby="process-title">
        <Container>
          <SectionHeader
            id="process-title"
            title={<>Cùng một quy trình <Hl>cho mọi dự án</Hl></>}
            lede="Mỗi bước có đầu ra cụ thể để bạn duyệt trước khi chuyển sang bước tiếp theo."
          />
          <ProcessList className="mt-14" />
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
