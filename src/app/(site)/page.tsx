import type { Metadata } from "next";

import { JsonLd } from "@/components/marketing/json-ld";
import { siteConfig } from "@/config/site";
import { Faq } from "@/features/landing/faq";
import { FinalCta } from "@/features/landing/final-cta";
import { Hero } from "@/features/landing/hero";
import { Pricing } from "@/features/landing/pricing";
import { Process } from "@/features/landing/process";
import { TemplateCategories } from "@/features/landing/categories";
import { FeaturedTemplates } from "@/features/landing/featured-templates";
import { getSettings } from "@/server/content/settings";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const { contact } = await getSettings();

  return (
    <>
      <Hero />
      <FeaturedTemplates />
      <TemplateCategories />
      <Pricing />
      <Process />
      <Faq />
      <FinalCta />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: siteConfig.name,
          url: siteConfig.url,
          description: siteConfig.description,
          ...(contact.email ? { email: contact.email } : {}),
          ...(contact.phone ? { telephone: contact.phone } : {}),
        }}
      />
    </>
  );
}
