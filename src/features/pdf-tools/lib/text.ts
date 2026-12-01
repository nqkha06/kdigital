"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";

/** Lấy văn bản từng trang (giữ xuống dòng theo pdf.js). */
export async function pageTexts(doc: PDFDocumentProxy, onPage?: (i: number) => void) {
  const out: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    onPage?.(i);
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let s = "";
    for (const item of content.items) {
      if (!("str" in item)) continue;
      s += item.str;
      if (item.hasEOL) s += "\n";
    }
    out.push(s);
    page.cleanup();
  }
  return out;
}

/** Bỏ dấu tiếng Việt, giữ nguyên độ dài chuỗi để vị trí khớp vẫn đúng với bản gốc. */
export function foldVi(s: string) {
  return Array.from(s, (ch) => {
    const f = ch.normalize("NFD").replace(/[̀-ͯ]/g, "");
    return f.length === 1 ? f : ch;
  })
    .join("")
    .replace(/[đĐ]/g, (c) => (c === "đ" ? "d" : "D"));
}
