import type { PDFPage } from "pdf-lib";

import type { Pos } from "../ui/kit";

/** Kích thước trang theo hướng hiển thị (đã tính /Rotate). */
export function visualSize(page: PDFPage) {
  const { width, height } = page.getCropBox();
  const r = ((page.getRotation().angle % 360) + 360) % 360;
  return r === 90 || r === 270 ? { w: height, h: width, r } : { w: width, h: height, r };
}

/** Đổi toạ độ hiển thị (gốc dưới-trái) sang toạ độ thật của trang, kèm góc xoay cần cộng thêm. */
export function toPageSpace(page: PDFPage, vx: number, vy: number) {
  const { x: ox, y: oy, width: W, height: H } = page.getCropBox();
  const r = ((page.getRotation().angle % 360) + 360) % 360;
  if (r === 90) return { x: ox + W - vy, y: oy + vx, rot: 90 };
  if (r === 180) return { x: ox + W - vx, y: oy + H - vy, rot: 180 };
  if (r === 270) return { x: ox + vy, y: oy + H - vx, rot: 270 };
  return { x: ox + vx, y: oy + vy, rot: 0 };
}

/** Góc dưới-trái (hiển thị) của hộp w×h đặt ở vị trí pos với lề m. */
export function anchorBox(pos: Pos, vw: number, vh: number, w: number, h: number, m: number) {
  const col = pos[1];
  const row = pos[0];
  const x = col === "l" ? m : col === "r" ? vw - m - w : (vw - w) / 2;
  const y = row === "b" ? m : row === "t" ? vh - m - h : (vh - h) / 2;
  return { x, y };
}

/**
 * Gốc vẽ (hiển thị) để một hộp w×h xoay góc deg quanh tâm (cx, cy).
 * pdf-lib xoay quanh gốc vẽ, nên dịch gốc ngược lại theo vector nửa hộp đã xoay.
 */
export function originForCenter(cx: number, cy: number, w: number, h: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  const dx = (w / 2) * Math.cos(a) - (h / 2) * Math.sin(a);
  const dy = (w / 2) * Math.sin(a) + (h / 2) * Math.cos(a);
  return { x: cx - dx, y: cy - dy };
}

export function toRoman(n: number) {
  const map: [number, string][] = [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
  let s = "";
  for (const [v, r] of map) while (n >= v) {
    s += r;
    n -= v;
  }
  return s;
}

export function toAlpha(n: number) {
  let s = "";
  while (n > 0) {
    n--;
    s = String.fromCharCode(97 + (n % 26)) + s;
    n = Math.floor(n / 26);
  }
  return s;
}

export type NumFormat = "1" | "i" | "I" | "a" | "A";
export function formatNumber(n: number, f: NumFormat, digits = 0) {
  switch (f) {
    case "i":
      return toRoman(n);
    case "I":
      return toRoman(n).toUpperCase();
    case "a":
      return toAlpha(n);
    case "A":
      return toAlpha(n).toUpperCase();
    default:
      return String(n).padStart(digits, "0");
  }
}

/** Đổi hình chữ nhật theo hướng hiển thị sang hình chữ nhật trong toạ độ trang. */
export function visualRectToPage(page: PDFPage, vx: number, vy: number, vw: number, vh: number) {
  const a = toPageSpace(page, vx, vy);
  const b = toPageSpace(page, vx + vw, vy + vh);
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) };
}

/**
 * Vẽ trang đã nhúng (embedPage) vào hộp đích, giữ hướng hiển thị của trang gốc (/Rotate r)
 * và co giãn vừa hộp, căn giữa. Trả về tỉ lệ đã dùng.
 */
export function drawPageInBox(
  target: PDFPage,
  embedded: import("pdf-lib").PDFEmbeddedPage,
  r: number,
  box: { x: number; y: number; w: number; h: number },
  degreesFn: (d: number) => import("pdf-lib").Rotation,
) {
  const W = embedded.width;
  const H = embedded.height;
  const vw = r === 90 || r === 270 ? H : W;
  const vh = r === 90 || r === 270 ? W : H;
  const s = Math.min(box.w / vw, box.h / vh);
  const x0 = box.x + (box.w - vw * s) / 2;
  const y0 = box.y + (box.h - vh * s) / 2;
  let x = x0;
  let y = y0;
  if (r === 90) y = y0 + vh * s;
  else if (r === 180) {
    x = x0 + vw * s;
    y = y0 + vh * s;
  } else if (r === 270) x = x0 + vw * s;
  target.drawPage(embedded, { x, y, xScale: s, yScale: s, rotate: degreesFn(-r) });
  return s;
}
