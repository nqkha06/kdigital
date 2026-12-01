"use client";

import * as React from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Loader2 } from "lucide-react";

import { renderPage } from "../lib/pdfjs";

/** Xem trước một trang lớn, có lớp phủ tuỳ biến (dùng cho cắt lề, cắt đôi…). */
export function PagePreview({ doc, page = 1, width = 520, overlay }: { doc: PDFDocumentProxy; page?: number; width?: number; overlay?: (size: { w: number; h: number }) => React.ReactNode }) {
  const [img, setImg] = React.useState<{ src: string; w: number; h: number } | null>(null);
  React.useEffect(() => {
    let alive = true;
    renderPage(doc, page, { width: width * 2 }).then((c) => alive && setImg({ src: c.toDataURL("image/jpeg", 0.85), w: c.width / 2, h: c.height / 2 }));
    return () => {
      alive = false;
    };
  }, [doc, page, width]);
  if (!img)
    return (
      <div className="flex h-80 items-center justify-center rounded-xl bg-surface-2">
        <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
      </div>
    );
  return (
    <div className="flex justify-center rounded-xl bg-surface-2 p-4 sm:p-6">
      <div className="relative max-w-full shadow-md" style={{ width: img.w }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img.src} alt={`Xem trước trang ${page}`} className="block h-auto w-full" />
        {overlay && <div className="pointer-events-none absolute inset-0 overflow-hidden">{overlay({ w: img.w, h: img.h })}</div>}
      </div>
    </div>
  );
}
