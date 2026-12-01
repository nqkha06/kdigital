"use client";

import * as React from "react";
import Image from "next/image";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Expand, Monitor, Smartphone, X } from "lucide-react";

import type { TemplateImageGroups, TemplateImageView } from "@/server/content/templates";
import { cn } from "@/lib/utils";
import { BrowserFrame, PhoneFrame } from "./frames";

type Device = "desktop" | "mobile";

/**
 * Trình xem sản phẩm của trang chi tiết mẫu: chọn Desktop/Mobile, chọn trang trong mẫu bằng dải ảnh nhỏ,
 * mở ảnh toàn trang trong hộp thoại. Dải ảnh nhỏ chính là gallery của mẫu.
 */
export function TemplateStage({ name, media }: { name: string; media: TemplateImageGroups }) {
  const desktopShots = dedupe([media.coverDesktop, ...media.screensDesktop]);
  const mobileShots = dedupe([media.coverMobile, ...media.screensMobile]);
  const [device, setDevice] = React.useState<Device>(desktopShots.length ? "desktop" : "mobile");
  const [index, setIndex] = React.useState(0);
  const [fullOpen, setFullOpen] = React.useState(false);

  const shots = device === "desktop" ? desktopShots : mobileShots;
  const active = shots[Math.min(index, shots.length - 1)];
  const full = device === "desktop" ? media.fullDesktop : media.fullMobile;

  if (!desktopShots.length && !mobileShots.length) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-lg border border-dashed border-border-strong bg-stage text-sm text-muted-foreground">
        Mẫu này chưa có ảnh chụp giao diện.
      </div>
    );
  }

  const switchDevice = (next: Device) => {
    setDevice(next);
    setIndex(0);
  };

  return (
    <div>
      <div className="relative overflow-hidden rounded-lg bg-stage">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
          {desktopShots.length > 0 && mobileShots.length > 0 ? (
            <div role="radiogroup" aria-label="Thiết bị xem trước" className="inline-flex rounded-md border border-border bg-surface p-0.5">
              <DeviceButton active={device === "desktop"} onClick={() => switchDevice("desktop")} icon={<Monitor aria-hidden />}>Desktop</DeviceButton>
              <DeviceButton active={device === "mobile"} onClick={() => switchDevice("mobile")} icon={<Smartphone aria-hidden />}>Mobile</DeviceButton>
            </div>
          ) : (
            <span className="text-sm font-medium text-muted-foreground">{device === "desktop" ? "Desktop" : "Mobile"}</span>
          )}
          {full && (
            <button
              type="button"
              onClick={() => setFullOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-heading transition-colors hover:border-border-strong"
            >
              <Expand className="size-4" aria-hidden /> <span className="hidden sm:inline">Xem toàn trang</span><span className="sm:hidden">Toàn trang</span>
            </button>
          )}
        </div>

        <div className={cn("px-4 pt-4 sm:px-8 sm:pt-6", device === "mobile" && "flex justify-center pb-8 sm:pb-10")}>
          {device === "desktop" ? (
            <BrowserFrame label={`${name} · ${active.label || "Trang chủ"}`} className="rounded-b-none border-b-0 shadow-frame">
              <div className="relative aspect-[16/10] bg-surface-2">
                <Image key={active.url} src={active.url} alt={active.alt} fill priority={index === 0} sizes="(min-width: 1320px) 840px, (min-width: 1024px) 64vw, 100vw" className="object-cover object-top" />
              </div>
            </BrowserFrame>
          ) : (
            <PhoneFrame className="w-[min(300px,72vw)]">
              <div className="relative aspect-[390/844]">
                <Image key={active.url} src={active.url} alt={active.alt} fill sizes="300px" className="object-cover object-top" />
              </div>
            </PhoneFrame>
          )}
        </div>
      </div>

      {shots.length > 1 && (
        <div className="mt-3">
          <p className="sr-only" id="stage-pages">Chọn trang để xem</p>
          <ul aria-labelledby="stage-pages" className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 pt-1 sm:mx-0 sm:px-1">
            {shots.map((shot, i) => (
              <li key={shot.url} className={device === "desktop" ? "w-36 shrink-0 sm:w-40" : "w-20 shrink-0"}>
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-pressed={i === index}
                  className="group block w-full text-left focus-visible:outline-none"
                >
                  <span
                    className={cn(
                      "relative block overflow-hidden rounded-md border bg-surface-2 transition-colors",
                      device === "desktop" ? "aspect-[16/10]" : "aspect-[390/844]",
                      i === index ? "border-heading ring-1 ring-heading" : "border-border group-hover:border-border-strong",
                      "group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring",
                    )}
                  >
                    <Image src={shot.url} alt="" fill sizes="160px" className="object-cover object-top" />
                  </span>
                  <span className={cn("mt-1.5 block truncate text-xs", i === index ? "font-semibold text-heading" : "text-muted-foreground")}>{shot.label || `Trang ${i + 1}`}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {full && (
        <DialogPrimitive.Root open={fullOpen} onOpenChange={setFullOpen}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-heading/70 data-[state=open]:animate-[fade-in_150ms_ease-out]" />
            <DialogPrimitive.Content aria-describedby={undefined} className="fixed inset-2 z-50 flex flex-col overflow-hidden rounded-lg bg-background outline-none sm:inset-6">
              <div className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border px-4 sm:px-6">
                <DialogPrimitive.Title className="truncate text-sm font-semibold text-heading">
                  {name} · {full.label || "Toàn trang"} · {device === "desktop" ? "Desktop" : "Mobile"}
                </DialogPrimitive.Title>
                <DialogPrimitive.Close aria-label="Đóng" className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-heading hover:bg-surface-2">
                  <X className="size-5" aria-hidden />
                </DialogPrimitive.Close>
              </div>
              <div className="min-h-0 flex-1 overflow-auto bg-stage p-3 sm:p-6">
                <FullPageImage image={full} device={device} />
              </div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      )}
    </div>
  );
}

/** Ảnh toàn trang: ảnh quá cao (>16383px) không qua bộ tối ưu ảnh. */
export function FullPageImage({ image, device }: { image: TemplateImageView; device: Device }) {
  return (
    <div className={cn("mx-auto", device === "mobile" ? "max-w-[390px]" : "max-w-[1440px]")}>
      <Image
        src={image.url}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes={device === "mobile" ? "390px" : "(min-width: 1440px) 1440px, 100vw"}
        unoptimized={image.height > 16383}
        className="h-auto w-full border border-border bg-surface"
      />
    </div>
  );
}

function DeviceButton({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-2 rounded-[6px] px-3 text-sm font-medium transition-colors [&_svg]:size-4",
        active ? "bg-heading text-background" : "text-muted-foreground hover:text-heading",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

function dedupe(list: (TemplateImageView | null)[]) {
  const seen = new Set<string>();
  return list.filter((x): x is TemplateImageView => {
    if (!x || seen.has(x.url)) return false;
    seen.add(x.url);
    return true;
  });
}
