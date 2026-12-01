import type { Metadata } from "next";

import { tangNangStudio } from "@/content/upcoming-templates";
import { CuratedShowcasePage } from "@/features/templates/curated-showcase-page";

export const metadata: Metadata = {
  title: `Mẫu website ${tangNangStudio.name}`,
  description: tangNangStudio.summary,
  alternates: { canonical: `/templates/${tangNangStudio.slug}` },
  openGraph: {
    title: `Mẫu website ${tangNangStudio.name}`,
    description: tangNangStudio.summary,
    images: [{ url: tangNangStudio.screenshots.homeDesktop, width: 1440, height: 900, alt: "Trang chủ mẫu Tầng Nắng Studio trên desktop" }],
  },
};

export default function TangNangStudioPage() {
  return <CuratedShowcasePage slug={tangNangStudio.slug} />;
}
