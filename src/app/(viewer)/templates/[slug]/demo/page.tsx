import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DemoViewer } from "@/features/templates/demo-viewer";
import { demoTarget, getTemplateBySlug, getTemplateSlugs } from "@/server/content/templates";

export async function generateStaticParams() {
  const slugs = await getTemplateSlugs();
  return slugs.length ? slugs : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/templates/[slug]/demo">): Promise<Metadata> {
  const { slug } = await params;
  const t = await getTemplateBySlug(slug);
  if (!t) return {};
  return {
    title: `Xem demo ${t.name}`,
    description: t.summary,
    alternates: { canonical: `/templates/${t.slug}` },
    robots: { index: false, follow: true },
  };
}

export default async function TemplateDemoPage({ params }: PageProps<"/templates/[slug]/demo">) {
  const { slug } = await params;
  const t = await getTemplateBySlug(slug);
  if (!t) notFound();
  const demo = demoTarget(t.demoUrl);
  if (!demo && !t.media.coverDesktop && !t.media.coverMobile) notFound();
  return <DemoViewer slug={t.slug} name={t.name} demo={demo} media={t.media} />;
}
