import type { Metadata } from "next";

import { requireUser } from "@/server/auth";
import { getSettings } from "@/server/content/settings";
import { SiteSettingsForm } from "@/features/admin/settings/forms";
import { AdminPageHeader } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Cài đặt website" };

export default async function SettingsPage() {
  await requireUser("settings.manage");
  const s = await getSettings();
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Cài đặt website" description="Thông tin dùng chung trên toàn bộ trang công khai." />
      <SiteSettingsForm contact={s.contact} announcement={s.announcement} social={s.social} />
    </div>
  );
}
