import * as React from "react";

import { cn } from "@/lib/utils";

/** Khung nội dung chung: max-width + padding ngang. */
export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-[1280px] px-5 sm:px-8", className)} {...props} />;
}

/** Section trang: padding dọc thống nhất. `tone` đổi màu nền. */
export function Section({
  className,
  tone = "default",
  ...props
}: React.ComponentProps<"section"> & { tone?: "default" | "surface" | "tint" | "navy" }) {
  return (
    <section
      className={cn(
        "py-20 sm:py-28",
        tone === "surface" && "border-y border-border bg-surface",
        tone === "tint" && "bg-tint",
        tone === "navy" && "bg-navy text-navy-foreground",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Tiêu đề section theo lưới Swiss: tiêu đề bên trái, đoạn dẫn và hành động bên phải.
 */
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
    <div className={cn("grid gap-6 md:grid-cols-12 md:items-end", className)}>
      <h2 id={id} className="text-h2 font-semibold md:col-span-6">
        {title}
      </h2>
      {(lede || action) && (
        <div className="flex flex-col gap-5 md:col-span-5 md:col-start-8">
          {lede && <p className="max-w-[52ch] text-muted-foreground leading-relaxed">{lede}</p>}
          {action}
        </div>
      )}
    </div>
  );
}
