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

/** Header công khai: logo · điều hướng chính · liên hệ + báo giá. Dữ liệu dịch vụ và thông báo lấy từ DB (đã cache). */
export async function SiteHeader() {
  const [services, settings] = await Promise.all([getServices(), getSettings()]);
  const serviceItems = toServiceNavItems(services);

  return (
    <>
      <AnnouncementBar announcement={settings.announcement} />
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/80">
        <Container className="flex h-16 items-center gap-4 lg:gap-8">
          <Logo size={40} />
          <div className="min-w-0 flex-1">
            <DesktopNav services={serviceItems} />
          </div>
          <div className="flex items-center gap-1">
            <Link href="/contact" className="hidden h-10 items-center rounded-md px-3 text-[0.9375rem] font-medium text-foreground transition-colors hover:bg-surface-2 hover:text-heading lg:inline-flex">
              Liên hệ
            </Link>
            <ThemeToggle className="hidden lg:inline-flex" />
            <Button asChild size="sm" className="ml-1 hidden sm:inline-flex">
              <Link href="/quote">Nhận báo giá</Link>
            </Button>
            <MobileNav services={serviceItems} />
          </div>
        </Container>
      </header>
    </>
  );
}
