import type { Metadata } from "next";

import { oakHome } from "@/content/upcoming-templates";
import { CuratedShowcasePage } from "@/features/templates/curated-showcase-page";

export const metadata: Metadata = {
  title: `Mẫu website ${oakHome.name}`,
  description: oakHome.summary,
  alternates: { canonical: `/templates/${oakHome.slug}` },
  openGraph: {
    title: `Mẫu website ${oakHome.name}`,
    description: oakHome.summary,
    images: [{ url: oakHome.screenshots.homeDesktop, width: 1440, height: 900, alt: "Trang chủ mẫu Oak & Home trên desktop" }],
  },
};

export default function OakHomeTemplatePage() {
  return <CuratedShowcasePage slug={oakHome.slug} />;
}
