"use client";

import { extOf, readBytes } from "./files";

/** Đọc ảnh (kể cả SVG) thành canvas, tôn trọng hướng EXIF. maxSide giới hạn cạnh dài (px). */
export async function imageToCanvas(file: File, opts: { maxSide?: number; svgScale?: number; background?: string } = {}) {
  const isSvg = extOf(file.name) === "svg" || file.type === "image/svg+xml";
  let source: CanvasImageSource;
  let w: number;
  let h: number;
  if (isSvg) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      await img.decode();
      w = img.naturalWidth || 800;
      h = img.naturalHeight || 600;
      const s = opts.svgScale ?? 2;
      w *= s;
      h *= s;
      source = img;
    } catch {
      URL.revokeObjectURL(url);
      throw new Error(`Không đọc được ${file.name}.`);
    }
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  } else {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      source = bmp;
      w = bmp.width;
      h = bmp.height;
    } catch {
      throw new Error(`Không đọc được ${file.name}. Trình duyệt không hỗ trợ định dạng này.`);
    }
  }
  if (opts.maxSide && Math.max(w, h) > opts.maxSide) {
    const r = opts.maxSide / Math.max(w, h);
    w = Math.round(w * r);
    h = Math.round(h * r);
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext("2d")!;
  if (opts.background) {
    ctx.fillStyle = opts.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ("close" in source && typeof source.close === "function") source.close();
  return canvas;
}

export async function canvasBytes(canvas: HTMLCanvasElement, type: "image/png" | "image/jpeg" | "image/webp", quality?: number) {
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Không mã hoá được ảnh."))), type, quality));
  return readBytes(blob);
}

/** Canvas có pixel trong suốt không (lấy mẫu để nhanh). */
export function hasAlpha(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const step = Math.max(4, Math.floor(data.length / 4 / 20000) * 4);
  for (let i = 3; i < data.length; i += step) if (data[i] < 250) return true;
  return false;
}
