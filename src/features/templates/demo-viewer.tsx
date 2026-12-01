"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Loader2, Monitor, Smartphone, Tablet } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { TemplateImageGroups, TemplateImageView } from "@/server/content/templates";
import { cn } from "@/lib/utils";

type Device = "desktop" | "tablet" | "mobile";
const widths: Record<Device, string> = { desktop: "100%", tablet: "820px", mobile: "390px" };

/**
 * Trình xem demo toàn màn hình. Có link demo → nhúng website demo (iframe) với ba khổ màn hình.
 * Chưa có link demo → cuộn ảnh chụp toàn trang (hoặc lần lượt các trang) theo desktop / mobile.
 */
export function DemoViewer({
  slug,
  name,
  demo,
  media,
}: {
  slug: string;
  name: string;
  demo: { href: string; external: boolean } | null;
  media: TemplateImageGroups;
}) {
  const desktopPages = pages(media.fullDesktop, [media.coverDesktop, ...media.screensDesktop]);
  const mobilePages = pages(media.fullMobile, [media.coverMobile, ...media.screensMobile]);
  const devices: Device[] = demo ? ["desktop", "tablet", "mobile"] : ([desktopPages.length && "desktop", mobilePages.length && "mobile"].filter(Boolean) as Device[]);
  const [device, setDevice] = React.useState<Device>(devices[0] ?? "desktop");
  const [loaded, setLoaded] = React.useState(false);

  const labels: Record<Device, string> = { desktop: "Desktop", tablet: "Tablet", mobile: "Mobile" };
  const icons: Record<Device, React.ReactNode> = { desktop: <Monitor aria-hidden />, tablet: <Tablet aria-hidden />, mobile: <Smartphone aria-hidden /> };

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-border bg-surface">
        <div className="flex h-14 items-center gap-3 px-3 sm:px-5">
          <Link href={`/templates/${slug}`} className="inline-flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-sm font-semibold text-heading hover:bg-surface-2">
            <ArrowLeft className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{name}</span>
          </Link>
          <div className="flex flex-1 justify-center">
            {devices.length > 1 && (
              <div role="radiogroup" aria-label="Khổ màn hình" className="inline-flex rounded-md border border-border bg-background p-0.5">
                {devices.map((d) => (
                  <button
                    key={d}
                    type="button"
                    role="radio"
                    aria-checked={device === d}
                    aria-label={labels[d]}
                    onClick={() => setDevice(d)}
                    className={cn(
                      "inline-flex h-8 items-center gap-2 rounded-[6px] px-2.5 text-sm font-medium transition-colors [&_svg]:size-4 sm:px-3",
                      device === d ? "bg-heading text-background" : "text-muted-foreground hover:text-heading",
                    )}
                  >
                    {icons[d]}
                    <span className="hidden md:inline">{labels[d]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {demo && (
            <a href={demo.href} target="_blank" rel="noopener noreferrer" aria-label="Mở bản demo trong tab mới" className="hidden size-9 items-center justify-center rounded-md text-heading hover:bg-surface-2 sm:inline-flex">
              <ExternalLink className="size-4" aria-hidden />
            </a>
          )}
          <Button asChild size="sm">
            <Link href={`/quote?template=${encodeURIComponent(slug)}`}>
              <span className="sm:hidden">Dùng mẫu</span>
              <span className="hidden sm:inline">Dùng mẫu này</span>
            </Link>
          </Button>
        </div>
        {demo?.external && (
          <p className="border-t border-border bg-surface-2 px-4 py-1.5 text-center text-xs text-muted-foreground">
            Một số website không cho nhúng vào trang khác. Nếu khung bên dưới trống, hãy{" "}
            <a href={demo.href} target="_blank" rel="noopener noreferrer" className="font-medium text-heading underline underline-offset-2">mở bản demo trong tab mới</a>.
          </p>
        )}
      </header>

      {demo ? (
        <div className="flex flex-1 justify-center p-0 sm:p-4">
          <div
            className={cn("relative w-full overflow-hidden bg-surface transition-[max-width] duration-300", device !== "desktop" && "sm:rounded-lg sm:border sm:border-border sm:shadow-frame")}
            style={{ maxWidth: widths[device] }}
          >
            {!loaded && (
              <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden /> Đang tải bản demo…
              </div>
            )}
            <iframe
              src={demo.href}
              title={`Bản demo ${name}`}
              onLoad={() => setLoaded(true)}
              className="relative block h-[calc(100dvh-3.5rem)] w-full border-0 sm:h-[calc(100dvh-5.5rem)]"
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-x-hidden px-3 py-4 sm:px-6 sm:py-8">
          <div className={cn("mx-auto flex flex-col gap-8", device === "mobile" ? "max-w-[390px]" : "max-w-[1440px]")}>
            {(device === "mobile" ? mobilePages : desktopPages).map((page, i) => (
              <figure key={page.url}>
                {page.label && i > 0 && <figcaption className="mb-2 text-sm font-medium text-muted-foreground">{page.label}</figcaption>}
                <Image
                  src={page.url}
                  alt={page.alt}
                  width={page.width}
                  height={page.height}
                  priority={i === 0}
                  sizes={device === "mobile" ? "390px" : "(min-width: 1440px) 1440px, 100vw"}
                  unoptimized={page.height > 16383}
                  className={cn("h-auto w-full bg-surface", device === "mobile" ? "rounded-[1.25rem] border-4 border-heading" : "rounded-md border border-border")}
                />
              </figure>
            ))}
            <p className="text-center text-xs text-muted-foreground">Ảnh chụp từ website mẫu. Nội dung, tên và giá trong ảnh là dữ liệu minh hoạ.</p>
          </div>
        </div>
      )}
    </>
  );
}

/** Có ảnh toàn trang → chỉ dùng ảnh đó; không có → các trang lần lượt (bỏ trùng). */
function pages(full: TemplateImageView | null, list: (TemplateImageView | null)[]) {
  if (full) return [full];
  const seen = new Set<string>();
  return list.filter((x): x is TemplateImageView => !!x && !seen.has(x.url) && !!seen.add(x.url));
}
