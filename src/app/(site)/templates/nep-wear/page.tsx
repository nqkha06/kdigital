import type { Metadata } from "next";

import { nepWear } from "@/content/upcoming-templates";
import { CuratedShowcasePage } from "@/features/templates/curated-showcase-page";

export const metadata: Metadata = {
  title: `Mẫu website ${nepWear.name}`,
  description: nepWear.summary,
  alternates: { canonical: `/templates/${nepWear.slug}` },
  openGraph: {
    title: `Mẫu website ${nepWear.name}`,
    description: nepWear.summary,
    images: [{ url: nepWear.screenshots.homeDesktop, width: 1440, height: 900, alt: "Trang chủ mẫu Nếp Wear trên desktop" }],
  },
};

export default function NepWearTemplatePage() {
  return <CuratedShowcasePage slug={nepWear.slug} />;
}
