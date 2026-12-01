import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Khung trình duyệt tối giản quanh ảnh chụp website. */
export function BrowserFrame({ label, children, className }: { label?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-lg border border-border bg-surface", className)}>
      <div className="flex h-7 items-center gap-3 border-b border-border px-3 sm:h-8">
        <span className="flex gap-1.5" aria-hidden>
          <span className="size-2 rounded-full bg-border-strong" />
          <span className="size-2 rounded-full bg-border-strong" />
          <span className="size-2 rounded-full bg-border-strong" />
        </span>
        {label && <span className="mx-auto max-w-[70%] truncate text-[11px] text-muted-foreground">{label}</span>}
        {label && <span className="w-9" aria-hidden />}
      </div>
      {children}
    </div>
  );
}

/** Khung điện thoại (viền mảnh, góc bo lớn) cho ảnh chụp mobile 390×844. */
export function PhoneFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-[1.6rem] border-[5px] border-heading bg-heading shadow-frame", className)}>
      <div className="overflow-hidden rounded-[1.25rem] bg-surface">{children}</div>
    </div>
  );
}
