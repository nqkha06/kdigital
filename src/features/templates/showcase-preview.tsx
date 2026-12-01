"use client";

import { useState } from "react";
import Image from "next/image";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Expand, Monitor, Smartphone, X } from "lucide-react";

import type { ShowcaseImage } from "@/content/template-showcases";

export function ShowcasePreview({ name, desktop, mobile, fullDesktop, fullMobile }: {
  name: string;
  desktop: ShowcaseImage;
  mobile?: ShowcaseImage | null;
  fullDesktop?: ShowcaseImage | null;
  fullMobile?: ShowcaseImage | null;
}) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [open, setOpen] = useState(false);
  const active = device === "mobile" && mobile ? mobile : desktop;
  const expanded = device === "mobile" && fullMobile ? fullMobile : device === "desktop" && fullDesktop ? fullDesktop : active;

  return <section id="preview" aria-label={`Xem trước mẫu ${name}`} className="scroll-mt-24 border-y border-border bg-surface py-8 sm:py-12">
    <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Giao diện thực tế <span className="mx-2 text-border-strong">/</span> {device === "desktop" ? "Desktop" : "Mobile"}</p>
        <div className="flex items-center gap-3">
          {mobile && <div role="group" aria-label="Chọn thiết bị xem trước" className="flex items-center gap-1 rounded-md border border-border bg-background p-1">
            <button type="button" aria-label="Xem giao diện desktop" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")} className={`inline-flex h-9 items-center gap-2 rounded px-3 text-sm font-medium transition-colors ${device === "desktop" ? "bg-heading text-background" : "text-muted-foreground hover:text-heading"}`}><Monitor className="size-4" aria-hidden /><span className="hidden sm:inline">Desktop</span></button>
            <button type="button" aria-label="Xem giao diện mobile" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")} className={`inline-flex h-9 items-center gap-2 rounded px-3 text-sm font-medium transition-colors ${device === "mobile" ? "bg-heading text-background" : "text-muted-foreground hover:text-heading"}`}><Smartphone className="size-4" aria-hidden /><span className="hidden sm:inline">Mobile</span></button>
          </div>}
          <button type="button" onClick={() => setOpen(true)} className="inline-flex h-11 items-center gap-2 rounded-md border border-border bg-background px-3 text-sm font-medium text-heading transition-colors hover:border-border-strong" aria-label="Xem ảnh toàn màn hình"><Expand className="size-4" aria-hidden /><span className="hidden sm:inline">Toàn màn hình</span></button>
        </div>
      </div>

      <div className={`mt-5 flex justify-center sm:mt-7 ${device === "mobile" && mobile ? "min-h-[560px] items-center py-5 sm:min-h-[730px]" : ""}`}>
        {device === "mobile" && mobile ? <div className="w-[min(310px,82vw)] overflow-hidden rounded-[24px] border-[6px] border-heading bg-heading">
          <div className="relative aspect-[390/844] overflow-hidden rounded-[17px] bg-background"><Image src={mobile.src} alt={mobile.alt} fill sizes="310px" className="object-cover object-top" /></div>
        </div> : <div className="w-full overflow-hidden rounded-lg border border-border-strong bg-background">
          <div className="flex h-9 items-center justify-between border-b border-border bg-background px-3 sm:h-11 sm:px-4">
            <div aria-hidden className="flex gap-1.5"><span className="size-1.5 rounded-full bg-border-strong sm:size-2" /><span className="size-1.5 rounded-full bg-border-strong sm:size-2" /><span className="size-1.5 rounded-full bg-border-strong sm:size-2" /></div>
            <span className="max-w-[60%] truncate text-[11px] font-medium text-muted-foreground sm:text-xs">{name} / Trang chủ</span>
            <span className="w-8" aria-hidden />
          </div>
          <div className="relative aspect-[16/9] overflow-hidden bg-surface-2"><Image src={desktop.src} alt={desktop.alt} fill priority sizes="(min-width: 1440px) 1376px, 100vw" className="object-cover object-top" /></div>
        </div>}
      </div>
      <p className="mt-4 text-right text-xs text-muted-foreground">Ảnh chụp từ website mẫu · {active.label}</p>
    </div>

    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-heading/75" />
        <DialogPrimitive.Content className="fixed inset-3 z-50 flex flex-col overflow-hidden rounded-md bg-background outline-none sm:inset-6" aria-describedby={undefined}>
          <div className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border px-4 sm:px-6">
            <DialogPrimitive.Title className="truncate text-sm font-semibold text-heading">{name} · {expanded.label}</DialogPrimitive.Title>
            <DialogPrimitive.Close aria-label="Đóng ảnh toàn màn hình" className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-heading hover:bg-surface-2"><X className="size-5" aria-hidden /></DialogPrimitive.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-auto bg-surface p-3 sm:p-6">
            <div className={`mx-auto ${device === "mobile" ? "max-w-[390px]" : "max-w-[1440px]"}`}>
              <Image src={expanded.src} alt={expanded.alt} width={expanded.width} height={expanded.height} sizes={device === "mobile" ? "390px" : "(min-width: 1440px) 1440px, 100vw"} unoptimized={expanded.height > 16383} className="h-auto w-full border border-border bg-background" />
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  </section>;
}
