"use client";

import type { PDFDocument as PDFDocumentType, PDFFont } from "pdf-lib";

import { readBytes } from "./files";

/** Tải pdf-lib khi cần để không làm nặng trang. */
export async function pdfLib() {
  return import("pdf-lib");
}

/** Mở PDF bằng pdf-lib. Báo lỗi rõ khi file có mật khẩu hoặc hỏng. */
export async function loadPdf(file: File | Blob | Uint8Array): Promise<PDFDocumentType> {
  const { PDFDocument } = await pdfLib();
  const bytes = file instanceof Uint8Array ? file : await readBytes(file);
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    const msg = String((e as Error)?.message ?? e);
    if (/encrypt/i.test(msg)) throw new Error("File đang được bảo vệ bằng mật khẩu. Hãy dùng công cụ Mở khóa PDF trước.");
    throw new Error("Không đọc được file PDF. File có thể bị hỏng; thử công cụ Sửa chữa PDF.");
  }
}

export type FontFamily = "sans" | "serif" | "mono" | "sans-bold";
const fontFiles: Record<FontFamily, string> = {
  sans: "/fonts/pdf/DejaVuSans.ttf",
  "sans-bold": "/fonts/pdf/DejaVuSans-Bold.ttf",
  serif: "/fonts/pdf/DejaVuSerif.ttf",
  mono: "/fonts/pdf/DejaVuSansMono.ttf",
};
const fontCache = new Map<FontFamily, Promise<Uint8Array>>();

/** Nhúng font có đủ dấu tiếng Việt (DejaVu, đã cắt bớt bảng chữ). */
export async function embedFont(doc: PDFDocumentType, family: FontFamily = "sans"): Promise<PDFFont> {
  const fontkit = (await import("@pdf-lib/fontkit")).default;
  doc.registerFontkit(fontkit);
  if (!fontCache.has(family)) {
    fontCache.set(
      family,
      fetch(fontFiles[family]).then((r) => {
        if (!r.ok) throw new Error("Không tải được font.");
        return r.arrayBuffer().then((b) => new Uint8Array(b));
      }),
    );
  }
  return doc.embedFont(await fontCache.get(family)!, { subset: true });
}

/** "#rrggbb" → rgb() của pdf-lib */
export async function hexColor(hex: string) {
  const { rgb } = await pdfLib();
  const n = parseInt(hex.replace("#", ""), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** Lưu PDF; đặt Producer để biết file đi qua KDigital Tools. */
export async function savePdf(doc: PDFDocumentType, opts: { producer?: boolean } = {}) {
  if (opts.producer !== false) doc.setProducer("KDigital PDF Tools");
  return doc.save({ useObjectStreams: true });
}

export const MM = 72 / 25.4;

export const PAPER: Record<string, [number, number]> = {
  A3: [841.89, 1190.55],
  A4: [595.28, 841.89],
  A5: [419.53, 595.28],
  Letter: [612, 792],
  Legal: [612, 1008],
};
