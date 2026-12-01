"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";

let lib: Promise<typeof import("pdfjs-dist")> | null = null;

/** Tải pdf.js + worker một lần. */
export function pdfjs() {
  if (!lib) {
    lib = import("pdfjs-dist").then((m) => {
      m.GlobalWorkerOptions.workerPort = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
      return m;
    });
  }
  return lib;
}

export async function openPdfjs(data: Uint8Array, password?: string): Promise<PDFDocumentProxy> {
  const m = await pdfjs();
  // pdf.js chuyển (transfer) buffer sang worker, nên truyền bản sao.
  const task = m.getDocument({ data: data.slice(), password, wasmUrl: "/pdfjs/wasm/", cMapUrl: "/pdfjs/cmaps/", cMapPacked: true, standardFontDataUrl: "/pdfjs/standard_fonts/" });
  try {
    return await task.promise;
  } catch (e) {
    const name = (e as { name?: string })?.name;
    if (name === "PasswordException") throw new Error("File đang được bảo vệ bằng mật khẩu. Hãy dùng công cụ Mở khóa PDF trước.");
    throw new Error("Không đọc được file PDF. File có thể bị hỏng.");
  }
}

/** Vẽ một trang ra canvas theo độ rộng mong muốn (px) hoặc tỉ lệ. */
export async function renderPage(
  doc: PDFDocumentProxy,
  pageNumber: number,
  opts: { width?: number; scale?: number; background?: string } = {},
) {
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const scale = opts.scale ?? (opts.width ? opts.width / base.width : 1);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = opts.background ?? "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  page.cleanup();
  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Không tạo được ảnh."))), type, quality));
}
