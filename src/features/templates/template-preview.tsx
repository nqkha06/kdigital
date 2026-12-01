import type { TemplateLayout } from "@/content/templates";
import { cn } from "@/lib/utils";

/**
 * Ảnh xem trước dạng sơ đồ cho website mẫu (vẽ bằng HTML/CSS, không phải ảnh chụp).
 * Khi có ảnh chụp thật từ TemplateImage, thay component này bằng next/image.
 */
export function TemplatePreview({
  layout,
  accent,
  className,
}: {
  layout: TemplateLayout;
  accent: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn("relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-surface p-3", className)}
      style={{ ["--accent" as string]: accent }}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="h-1.5 w-10 rounded-full bg-heading/70" />
        <span className="flex gap-1.5">
          <span className="h-1.5 w-5 rounded-full bg-muted-foreground/30" />
          <span className="h-1.5 w-5 rounded-full bg-muted-foreground/30" />
          <span className="h-1.5 w-5 rounded-full bg-muted-foreground/30" />
        </span>
      </div>
      {layout === "editorial" && <Editorial />}
      {layout === "storefront" && <Storefront />}
      {layout === "booking" && <Booking />}
      {layout === "product" && <Product />}
    </div>
  );
}

const accentBg = "bg-[var(--accent)]";
const accentSoft = "bg-[color-mix(in_oklab,var(--accent)_16%,var(--surface))]";

function Editorial() {
  return (
    <div className="flex h-[calc(100%-1.25rem)] flex-col gap-2">
      <div className={cn("flex-[1.6] rounded-md", accentBg)} style={{ opacity: 0.85 }} />
      <div className="grid flex-1 grid-cols-3 gap-2">
        <div className={cn("rounded-md", accentSoft)} />
        <div className={cn("rounded-md", accentSoft)} />
        <div className={cn("rounded-md", accentSoft)} />
      </div>
    </div>
  );
}

function Storefront() {
  return (
    <div className="flex h-[calc(100%-1.25rem)] flex-col gap-2">
      <div className={cn("flex h-1/3 items-center gap-2 rounded-md px-3", accentSoft)}>
        <div className="flex flex-1 flex-col gap-1.5">
          <span className="h-2 w-3/4 rounded-full bg-heading/70" />
          <span className={cn("h-3 w-10 rounded-sm", accentBg)} />
        </div>
        <div className={cn("h-4/5 w-1/3 rounded-md", accentBg)} style={{ opacity: 0.8 }} />
      </div>
      <div className="grid flex-1 grid-cols-4 gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-1">
            <div className="flex-1 rounded-sm bg-surface-2" />
            <span className="h-1 w-3/4 rounded-full bg-muted-foreground/30" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Booking() {
  return (
    <div className="grid h-[calc(100%-1.25rem)] grid-cols-5 gap-2">
      <div className="col-span-3 flex flex-col justify-center gap-1.5 rounded-md bg-surface-2 p-3">
        <span className="h-2 w-4/5 rounded-full bg-heading/70" />
        <span className="h-2 w-3/5 rounded-full bg-heading/70" />
        <span className="mt-1 h-1.5 w-full rounded-full bg-muted-foreground/25" />
        <span className={cn("mt-2 h-3.5 w-14 rounded-sm", accentBg)} />
      </div>
      <div className="col-span-2 grid grid-cols-3 content-start gap-1 rounded-md border border-border p-2">
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={i} className={cn("aspect-square rounded-[3px]", i === 5 ? accentBg : "bg-surface-2")} />
        ))}
      </div>
    </div>
  );
}

function Product() {
  return (
    <div className="flex h-[calc(100%-1.25rem)] flex-col items-center gap-2 text-center">
      <span className="mt-1 h-2 w-1/2 rounded-full bg-heading/70" />
      <span className="h-1.5 w-1/3 rounded-full bg-muted-foreground/30" />
      <span className={cn("h-3.5 w-14 rounded-sm", accentBg)} />
      <div className={cn("mt-1 w-4/5 flex-1 rounded-t-md border border-b-0 border-border", accentSoft)} />
    </div>
  );
}
