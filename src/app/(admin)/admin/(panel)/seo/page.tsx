import type { Metadata } from "next";

import { requireUser } from "@/server/auth";
import { getSettings } from "@/server/content/settings";
import { SeoSettingsForm } from "@/features/admin/settings/forms";
import { AdminPageHeader } from "@/features/admin/ui";

export const metadata: Metadata = { title: "SEO" };

export default async function SeoPage() {
  await requireUser("seo.manage");
  const { seo } = await getSettings();
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="SEO" description="Thiết lập SEO mặc định. Sitemap và robots.txt sẽ được bổ sung ở Phase 4." />
      <SeoSettingsForm seo={seo} />
    </div>
  );
}
