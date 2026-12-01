"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Loader2, Minus, Plus, Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { renderPage } from "../lib/pdfjs";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";
import type { ToolProps } from "./types";

const ZOOMS = [50, 75, 100, 125, 150, 200];

/** Xem PDF bằng pdf.js (không phụ thuộc trình đọc của trình duyệt) và in. */
export default function ViewerTool({ preset }: ToolProps) {
  const printMode = preset.mode === "print";
  const pdf = useSinglePdf();
  const [zoom, setZoom] = React.useState(100);
  const [printing, setPrinting] = React.useState<string | null>(null);
  const [printImgs, setPrintImgs] = React.useState<string[]>([]);

  const doPrint = async () => {
    const doc = pdf.doc;
    if (!doc) return;
    const imgs: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      setPrinting(`Đang chuẩn bị trang ${i}/${doc.numPages}…`);
      const c = await renderPage(doc, i, { scale: 150 / 72 });
      imgs.push(c.toDataURL("image/jpeg", 0.92));
      c.width = c.height = 0;
    }
    setPrintImgs(imgs);
    setPrinting(null);
  };

  React.useEffect(() => {
    if (printImgs.length === 0) return;
    const done = () => setPrintImgs([]);
    window.addEventListener("afterprint", done, { once: true });
    const t = setTimeout(() => window.print(), 300);
    return () => {
      clearTimeout(t);
      window.removeEventListener("afterprint", done);
    };
  }, [printImgs]);

  if (!pdf.file) return <SinglePdfPicker {...pdf} />;

  return (
    <div>
      <div className="sticky top-[72px] z-20 mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface/95 p-2 backdrop-blur print:hidden">
        <span className="min-w-0 flex-1 truncate px-2 text-sm font-medium text-heading">
          {pdf.file.name}
          {pdf.doc && <span className="ml-2 font-normal text-muted-foreground">{pdf.doc.numPages} trang</span>}
        </span>
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" aria-label="Thu nhỏ" onClick={() => setZoom((z) => ZOOMS[Math.max(0, ZOOMS.indexOf(z) - 1)])} disabled={zoom === ZOOMS[0]}>
            <Minus aria-hidden />
          </Button>
          <span className="w-12 text-center text-sm tabular-nums">{zoom}%</span>
          <Button size="sm" variant="ghost" aria-label="Phóng to" onClick={() => setZoom((z) => ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z) + 1)])} disabled={zoom === ZOOMS[ZOOMS.length - 1]}>
            <Plus aria-hidden />
          </Button>
        </div>
        <Button size="sm" variant={printMode ? "primary" : "secondary"} onClick={doPrint} disabled={!pdf.doc || !!printing}>
          {printing ? <Loader2 className="animate-spin" aria-hidden /> : <Printer aria-hidden />}
          {printing ?? "In"}
        </Button>
        <Button size="sm" variant="ghost" onClick={pdf.clear}>Đổi file</Button>
      </div>
      {pdf.doc && (
        <div className="flex flex-col items-center gap-5 overflow-x-auto rounded-2xl bg-surface-2 p-3 sm:p-6 print:hidden">
          {Array.from({ length: pdf.doc.numPages }, (_, i) => (
            <ViewPage key={i} doc={pdf.doc!} page={i + 1} zoom={zoom} />
          ))}
        </div>
      )}
      {printImgs.length > 0 &&
        createPortal(
          <div className="kd-print-area">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {printImgs.map((src, i) => <img key={i} src={src} alt="" className="kd-print-page" />)}
          </div>,
          document.body,
        )}
    </div>
  );
}

function ViewPage({ doc, page, zoom }: { doc: PDFDocumentProxy; page: number; zoom: number }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState<{ w: number; h: number } | null>(null);
  const [img, setImg] = React.useState<{ src: string; zoom: number } | null>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    doc.getPage(page).then((p) => {
      const v = p.getViewport({ scale: 1 });
      if (alive) setSize({ w: v.width, h: v.height });
    });
    return () => {
      alive = false;
    };
  }, [doc, page]);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => setVisible(e.some((x) => x.isIntersecting)), { rootMargin: "800px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  React.useEffect(() => {
    if (!visible || (img && img.zoom === zoom)) return;
    let alive = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    renderPage(doc, page, { scale: (zoom / 100) * (96 / 72) * dpr }).then((c) => {
      if (alive) setImg({ src: c.toDataURL("image/jpeg", 0.9), zoom });
      c.width = c.height = 0;
    });
    return () => {
      alive = false;
    };
  }, [visible, zoom, doc, page, img]);

  const w = size ? size.w * (96 / 72) * (zoom / 100) : 600;
  const h = size ? size.h * (96 / 72) * (zoom / 100) : 848;
  return (
    <div ref={ref} className="relative shrink-0 bg-white shadow-md" style={{ width: w, height: h, maxWidth: zoom <= 100 ? "100%" : undefined, aspectRatio: size ? `${size.w} / ${size.h}` : undefined }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {img ? <img src={img.src} alt={`Trang ${page}`} className="size-full" /> : <Loader2 className="absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 animate-spin text-muted-foreground" aria-hidden />}
      <span className="absolute -bottom-5 right-0 text-xs text-muted-foreground">{page}</span>
    </div>
  );
}
