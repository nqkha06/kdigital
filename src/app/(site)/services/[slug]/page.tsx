import { Hl, withHighlight } from "@/components/ui/highlight";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container, Section, SectionHeader } from "@/components/ui/section";
import { CtaBand } from "@/components/marketing/cta-band";
import { FaqBlock } from "@/components/marketing/faq-block";
import { JsonLd } from "@/components/marketing/json-ld";
import { PageHeader } from "@/components/marketing/page-header";
import { siteConfig } from "@/config/site";
import { getServiceBySlug, getServices } from "@/server/content/queries";
import { ServiceIcon } from "@/lib/service-icons";
import { ProcessList } from "@/components/marketing/process-list";
import { tones } from "@/lib/tones";
import { cn, formatVnd } from "@/lib/utils";

export async function generateStaticParams() {
  const services = await getServices();
  // Cache Components yêu cầu ít nhất một tham số; "_" sẽ trả về 404.
  return services.length ? services.map((s) => ({ slug: s.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);
  if (!service) return {};
  const title = service.seoTitle || service.name;
  const description = service.seoDescription || service.description;
  return {
    title,
    description,
    alternates: { canonical: `/services/${service.slug}` },
    openGraph: { title, description },
  };
}

export default async function ServiceDetailPage({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);
  if (!service) notFound();
  const others = (await getServices()).filter((s) => s.slug !== service.slug).slice(0, 3);
  const detail = service;

  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Dịch vụ", href: "/services" },
          { label: service.name, href: `/services/${service.slug}` },
        ]}
        icon={
          <span className={cn("inline-flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 text-sm font-medium", tones[service.tone].soft, tones[service.tone].fg)}>
            <span className="inline-flex size-7 items-center justify-center rounded-full bg-surface">
              <ServiceIcon name={service.icon} className="size-4" />
            </span>
            {service.name}
          </span>
        }
        title={withHighlight(detail.headline)}
        lede={<>{detail.intro}{service.priceFrom !== null && <span className="mt-4 block font-semibold text-heading">Giá {service.priceStatus === "PROPOSED" ? "tham khảo " : "khởi điểm "}từ {formatVnd(service.priceFrom)}. {service.priceNote}</span>}</>}
        actions={
          <>
            <Button asChild size="lg">
              <Link href={`/quote?service=${service.slug}`}>Yêu cầu báo giá</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/contact">Nhận tư vấn</Link>
            </Button>
          </>
        }
      />

      <Section aria-labelledby="features-title">
        <Container>
          <SectionHeader id="features-title" title={<>Bạn <Hl>nhận được gì</Hl></>} lede={service.description} />
          <ul className="mt-14 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {detail.features.map((f) => (
              <li key={f.title} className="bg-surface p-7">
                <h3 className="flex items-start gap-2.5 font-semibold">
                  <span className={cn("mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full", tones[service.tone].soft)}>
                    <Check className={cn("size-3", tones[service.tone].fg)} aria-hidden />
                  </span>
                  {f.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section tone="tint" aria-labelledby="audience-title">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 id="audience-title" className="text-h2 font-semibold">
                Phù hợp <Hl>với ai</Hl>
              </h2>
            </div>
            <ul className="border-t border-border lg:col-span-7">
              {detail.audiences.map((a) => (
                <li key={a.title} className="grid gap-2 border-b border-border py-6 sm:grid-cols-[220px_1fr] sm:gap-8">
                  <h3 className="font-semibold">{a.title}</h3>
                  <p className="leading-relaxed text-muted-foreground">{a.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </Section>

      <Section aria-labelledby="process-title">
        <Container>
          <SectionHeader id="process-title" title={<>Quy trình <Hl>triển khai</Hl></>} lede="Năm bước, mỗi bước có đầu ra để bạn duyệt." />
          <ProcessList className="mt-14" />
        </Container>
      </Section>

      <FaqBlock items={detail.faqs} title={`Câu hỏi về ${service.name.toLowerCase()}`} />

      <Section aria-labelledby="related-title">
        <Container>
          <h2 id="related-title" className="text-h3 font-semibold">
            Dịch vụ khác
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {others.map((s) => (
              <li key={s.slug}>
                <Link href={`/services/${s.slug}`} className={cn("group flex items-center gap-4 rounded-lg border border-border bg-surface p-5", tones[s.tone].ring)}>
                  <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-md", tones[s.tone].soft, tones[s.tone].fg)}>
                    <ServiceIcon name={s.icon} className="size-[18px]" />
                  </span>
                  <span className="font-medium text-heading group-hover:text-primary">{s.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <CtaBand primary={{ label: "Yêu cầu báo giá", href: `/quote?service=${service.slug}` }} secondary={{ label: "Liên hệ tư vấn", href: "/contact" }} />

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: service.name,
          description: detail.seoDescription || detail.description,
          serviceType: service.name,
          areaServed: "VN",
          provider: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
          url: new URL(`/services/${service.slug}`, siteConfig.url).toString(),
        }}
      />
    </>
  );
}

