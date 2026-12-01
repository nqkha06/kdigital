import { Hl } from "@/components/ui/highlight";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Container, Section } from "@/components/ui/section";
import { CtaBand } from "@/components/marketing/cta-band";
import { PageHeader } from "@/components/marketing/page-header";
import { getProjects } from "@/server/content/queries";

export const metadata: Metadata = {
  title: "Dự án",
  description: "Các dự án website và ứng dụng web đã được KDigital công bố.",
  alternates: { canonical: "/projects" },
};

export default async function ProjectsPage() {
  const projects = await getProjects();
  return (
    <>
      <PageHeader
        crumbs={[{ label: "Dự án", href: "/projects" }]}
        title={<>Dự án <Hl>KDigital</Hl></>}
        lede="Hồ sơ các dự án đã ra mắt và được phép công bố."
      />
      <Section aria-label="Danh sách dự án">
        <Container>
          {projects.length > 0 ? (
            <ul className="grid gap-x-8 gap-y-14 md:grid-cols-2">
              {projects.map((p) => (
                <li key={p.slug}>
                  <Link href={`/projects/${p.slug}`} className="group block">
                    <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-border bg-surface-2">
                      {p.coverUrl && <Image src={p.coverUrl} alt={p.name} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.02]" />}
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {p.services.map((s) => <Badge key={s} variant="outline">{s}</Badge>)}
                    </div>
                    <h2 className="mt-3 text-h3 font-semibold group-hover:text-primary">{p.name}</h2>
                    <p className="mt-2 leading-relaxed text-muted-foreground">{p.summary}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-border bg-surface px-6 py-12 sm:px-10">
              <h2 className="text-h3 font-semibold">Hồ sơ dự án đang được biên tập</h2>
              <p className="mt-3 max-w-2xl text-muted-foreground">Hiện chưa có case study khách hàng được công bố. Bạn có thể xem các giao diện đang phát triển trong kho website mẫu.</p>
              <Link href="/templates" className="mt-6 inline-block font-semibold text-primary underline underline-offset-4">Xem website mẫu ↗</Link>
            </div>
          )}
        </Container>
      </Section>
      <CtaBand />
    </>
  );
}
