import * as React from "react";

import { cn } from "@/lib/utils";

/** Khung nội dung chung: rộng tối đa 1320px, lề 20 / 32 / 40px. */
export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10", className)} {...props} />;
}

/**
 * Section trang: khoảng cách dọc thống nhất (64px mobile, 96px desktop; `compact` 48/64px).
 * `tone` đổi nền: surface (trắng, viền trên dưới), tint (xám nhạt), navy (nền tối).
 */
export function Section({
  className,
  tone = "default",
  compact = false,
  ...props
}: React.ComponentProps<"section"> & { tone?: "default" | "surface" | "tint" | "navy"; compact?: boolean }) {
  return (
    <section
      className={cn(
        compact ? "py-12 sm:py-16" : "py-16 sm:py-24",
        tone === "surface" && "border-y border-border bg-surface",
        tone === "tint" && "bg-tint",
        tone === "navy" && "bg-navy text-navy-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** Tiêu đề section: tiêu đề bên trái, đoạn dẫn và hành động bên phải (màn lớn). */
export function SectionHeader({
  title,
  lede,
  action,
  id,
  className,
}: {
  title: React.ReactNode;
  lede?: React.ReactNode;
  action?: React.ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-5 md:grid-cols-12 md:items-end md:gap-8", className)}>
      <h2 id={id} className="font-display text-h2 font-semibold text-heading md:col-span-7">
        {title}
      </h2>
      {(lede || action) && (
        <div className="flex flex-col items-start gap-4 md:col-span-5">
          {lede && <p className="max-w-[48ch] leading-relaxed text-muted-foreground">{lede}</p>}
          {action}
        </div>
      )}
    </div>
  );
}
