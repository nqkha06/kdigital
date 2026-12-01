import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/marketing/json-ld";
import { siteConfig } from "@/config/site";
import { TemplateDetailView } from "@/features/templates/template-detail";
import { getOptionalFeatures } from "@/server/content/queries";
import { getRelatedTemplates, getTemplateBySlug, getTemplateSlugs } from "@/server/content/templates";

export async function generateStaticParams() {
  const slugs = await getTemplateSlugs();
  return slugs.length ? slugs : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/templates/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = await getTemplateBySlug(slug);
  if (!t) return {};
  const title = t.seoTitle || `Mẫu website ${t.name} — ${t.category.name}`;
  const description = t.seoDescription || t.summary;
  const cover = t.media.coverDesktop;
  return {
    title,
    description,
    alternates: { canonical: `/templates/${t.slug}` },
    openGraph: {
      title,
      description,
      ...(cover ? { images: [{ url: cover.url, width: cover.width, height: cover.height, alt: cover.alt }] } : {}),
    },
  };
}

export default async function TemplateDetailPage({ params }: PageProps<"/templates/[slug]">) {
  const { slug } = await params;
  const t = await getTemplateBySlug(slug);
  if (!t) notFound();
  const [related, optionalFeatures] = await Promise.all([getRelatedTemplates(t.slug, t.category.slug, t.industry), getOptionalFeatures()]);

  return (
    <>
      <TemplateDetailView template={t} related={related} optionalFeatures={optionalFeatures} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: `Mẫu website ${t.name}`,
          description: t.summary,
          category: t.category.name,
          brand: { "@type": "Brand", name: siteConfig.name },
          ...(t.media.coverDesktop ? { image: new URL(t.media.coverDesktop.url, siteConfig.url).toString() } : {}),
          ...(t.priceFrom !== null
            ? { offers: { "@type": "Offer", priceCurrency: "VND", price: t.priceFrom, availability: "https://schema.org/InStock", url: new URL(`/templates/${t.slug}`, siteConfig.url).toString() } }
            : {}),
        }}
      />
    </>
  );
}
