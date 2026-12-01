import type { Metadata } from "next";

import { lumora } from "@/content/upcoming-templates";
import { CuratedShowcasePage } from "@/features/templates/curated-showcase-page";

export const metadata: Metadata = {
  title: `Mẫu website ${lumora.name}`,
  description: lumora.summary,
  alternates: { canonical: `/templates/${lumora.slug}` },
  openGraph: {
    title: `Mẫu website ${lumora.name}`,
    description: lumora.summary,
    images: [{ url: lumora.screenshots.homeDesktop, width: 1440, height: 900, alt: "Trang chủ mẫu Lumora Studio trên desktop" }],
  },
};

export default function LumoraTemplatePage() {
  return <CuratedShowcasePage slug={lumora.slug} />;
}
