import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Check, ExternalLink } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/section";
import { CtaBand } from "@/components/marketing/cta-band";
import { PageHeader } from "@/components/marketing/page-header";
import { getProjectBySlug } from "@/server/content/queries";

/* Dữ liệu từ bảng Project ("use cache" + tag "projects"); render theo yêu cầu vì danh sách có thể trống. */

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProjectBySlug(slug);
  if (!p) return {};
  return {
    title: p.seoTitle || p.name,
    description: p.seoDescription || p.summary,
    alternates: { canonical: `/projects/${p.slug}` },
    openGraph: { title: p.name, description: p.summary, ...(p.coverUrl ? { images: [p.coverUrl] } : {}) },
  };
}

export default async function ProjectDetailPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const p = await getProjectBySlug(slug);
  if (!p) notFound();

  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Dự án", href: "/projects" },
          { label: p.name, href: `/projects/${p.slug}` },
        ]}
        title={p.name}
        lede={p.summary}
        actions={
          p.liveUrl ? (
            <Button asChild variant="secondary">
              <a href={p.liveUrl} target="_blank" rel="noopener noreferrer">
                Xem website thực tế
                <ExternalLink aria-hidden />
              </a>
            </Button>
          ) : undefined
        }
        aside={
          <dl className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <dt className="text-muted-foreground">Khách hàng</dt>
              <dd className="mt-1 font-medium text-heading">{p.client}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Năm</dt>
              <dd className="mt-1 font-medium text-heading">{p.year}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">Công nghệ</dt>
              <dd className="mt-2 flex flex-wrap gap-2">
                {p.tech.map((t) => (
                  <Badge key={t} variant="outline">
                    {t}
                  </Badge>
                ))}
              </dd>
            </div>
          </dl>
        }
      />

      <Section>
        <Container className="grid gap-14 lg:grid-cols-12">
          <div className="flex flex-col gap-12 lg:col-span-7">
            <section>
              <h2 className="text-h3 font-semibold">Yêu cầu</h2>
              <p className="mt-4 leading-relaxed text-muted-foreground">{p.requirements}</p>
            </section>
            <section>
              <h2 className="text-h3 font-semibold">Giải pháp</h2>
              <p className="mt-4 leading-relaxed text-muted-foreground">{p.solution}</p>
            </section>
          </div>
          <section className="lg:col-span-4 lg:col-start-9">
            <h2 className="text-h3 font-semibold">Kết quả</h2>
            <ul className="mt-4 flex flex-col gap-3">
              {p.results.map((r) => (
                <li key={r} className="flex items-start gap-3">
                  <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
                  {r}
                </li>
              ))}
            </ul>
          </section>
        </Container>
      </Section>

      {p.images.length > 0 && (
        <Section tone="surface" aria-label="Hình ảnh dự án">
          <Container className="grid gap-6 md:grid-cols-2">
            {p.images.map((img) => (
              <div key={img.id} className="relative aspect-[16/10] overflow-hidden rounded-xl border border-border">
                <Image src={img.url} alt={img.alt || p.name} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
              </div>
            ))}
          </Container>
        </Section>
      )}

      <CtaBand />
    </>
  );
}
