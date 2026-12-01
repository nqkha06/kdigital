import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { toServiceNavItems } from "@/config/navigation";
import { getServices } from "@/server/content/queries";
import { getSettings } from "@/server/content/settings";
import { AnnouncementBar } from "./announcement-bar";
import { DesktopNav } from "./desktop-nav";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";

/** Header công khai — dữ liệu dịch vụ và thông báo lấy từ DB (đã cache). */
export async function SiteHeader() {
  const [services, settings] = await Promise.all([getServices(), getSettings()]);
  const serviceItems = toServiceNavItems(services);

  return (
    <>
      <AnnouncementBar announcement={settings.announcement} />
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
        <Container className="flex h-[72px] items-center gap-6">
          <Logo showTagline="responsive" size={54} />
          <div className="flex-1 xl:flex xl:justify-center">
            <DesktopNav services={serviceItems} />
          </div>
          <div className="flex items-center gap-1.5">
            <ThemeToggle className="hidden xl:inline-flex" />
            <Button asChild size="sm" className="hidden h-10 rounded-full px-5 sm:inline-flex">
              <Link href="/quote">Nhận báo giá</Link>
            </Button>
            <MobileNav services={serviceItems} />
          </div>
        </Container>
      </header>
    </>
  );
}
