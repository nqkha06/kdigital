import Image from "next/image";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Tiêu đề section của landing: chữ display lớn, căn trái. */
export function LpHeading({
  id,
  children,
  className,
  as: Tag = "h2",
}: {
  id?: string;
  children: ReactNode;
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <Tag
      id={id}
      className={cn(
        "font-display text-[clamp(2.25rem,1.4rem+3.4vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.035em]",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function LpContainer({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[1280px] px-5 sm:px-8", className)}>{children}</div>;
}

/** Khung trình duyệt tối giản bao quanh ảnh chụp website. */
export function BrowserFrame({
  address,
  children,
  className,
  dark = false,
}: {
  address: string;
  children: ReactNode;
  className?: string;
  dark?: boolean;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[14px] border",
        dark ? "border-white/10 bg-[#111c33]" : "border-border bg-surface dark:border-white/10",
        className,
      )}
    >
      <div className={cn("flex h-8 items-center gap-3 border-b px-3", dark ? "border-white/10" : "border-border dark:border-white/10")}>
        <span className="flex gap-1.5" aria-hidden>
          <span className="size-2 rounded-full bg-[#e5e7eb] dark:bg-white/20" />
          <span className="size-2 rounded-full bg-[#e5e7eb] dark:bg-white/20" />
        </span>
        <span className="mx-auto truncate rounded-md bg-surface-2 px-3 py-0.5 text-[11px] text-muted-foreground dark:bg-white/5">{address}</span>
        <span className="w-6" aria-hidden />
      </div>
      {children}
    </div>
  );
}

/** Ảnh chụp toàn trang, cắt theo khung; trong `.group` khi hover sẽ cuộn xuống cuối trang. */
export function Shot({
  src,
  alt,
  sizes,
  aspect = "aspect-[16/10]",
  priority = false,
  scrollable = true,
  pageHeight,
}: {
  src: string;
  alt: string;
  sizes: string;
  aspect?: string;
  priority?: boolean;
  scrollable?: boolean;
  /** Chiều cao ảnh (px ở 1440 rộng) để chỉnh tốc độ cuộn cho đều. */
  pageHeight?: number;
}) {
  const duration = pageHeight ? Math.min(9, Math.max(3, pageHeight / 450)) : 6;
  return (
    <div
      className={cn("relative overflow-hidden bg-surface-2", aspect, scrollable && "lp-shot")}
      style={{ ["--lp-scroll-duration" as string]: `${duration}s` }}
    >
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={scrollable ? undefined : "object-cover object-top"} />
    </div>
  );
}
