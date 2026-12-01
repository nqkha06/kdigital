"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";

import { canvasBytes } from "./images";
import { pdfLib } from "./pdf";
import { renderPage } from "./pdfjs";

/**
 * Dựng lại PDF từ ảnh của từng trang (giữ kích thước trang theo điểm).
 * transform: chỉnh canvas trước khi nhúng (đảo màu, thang xám, vẽ ô đen…).
 * only: chỉ raster hoá các trang này (0-based); trang khác được chép nguyên (giữ vector, chữ).
 */
export async function rasterizePages(
  doc: PDFDocumentProxy,
  original: Uint8Array,
  opts: {
    dpi: number;
    quality?: number;
    transform?: (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, pageIndex: number) => void;
    only?: Set<number>;
    progress?: (msg: string) => void;
  },
) {
  const { PDFDocument } = await pdfLib();
  const out = await PDFDocument.create();
  const src = opts.only ? await PDFDocument.load(original, { updateMetadata: false }) : null;
  for (let i = 0; i < doc.numPages; i++) {
    opts.progress?.(`Đang xử lý trang ${i + 1}/${doc.numPages}…`);
    if (src && !opts.only!.has(i)) {
      const [p] = await out.copyPages(src, [i]);
      out.addPage(p);
      continue;
    }
    const page = await doc.getPage(i + 1);
    const vp = page.getViewport({ scale: 1 });
    const canvas = await renderPage(doc, i + 1, { scale: opts.dpi / 72 });
    const ctx = canvas.getContext("2d")!;
    opts.transform?.(ctx, canvas, i);
    const img = await out.embedJpg(await canvasBytes(canvas, "image/jpeg", (opts.quality ?? 85) / 100));
    const pdfPage = out.addPage([vp.width, vp.height]);
    pdfPage.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
    canvas.width = canvas.height = 0;
  }
  return out;
}
