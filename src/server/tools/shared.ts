import "server-only";

import { run, ToolError } from "./engine";

/** Kiểu dữ liệu và tiện ích dùng chung cho các thao tác xử lý file phía máy chủ. */
export type Input = { name: string; bytes: Buffer };
export type Output = { name: string; bytes: Buffer; type: string; note?: string };
export type Options = Record<string, unknown>;

export const base = (n: string) => n.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]+/g, "_").slice(0, 120) || "file";
export const ext = (n: string) => (/\.([a-z0-9]+)$/i.exec(n)?.[1] ?? "").toLowerCase();
export const PDF = "application/pdf";

export function assertPdf(input: Input) {
  if (input.bytes.subarray(0, 1024).indexOf("%PDF") === -1) throw new ToolError(`${input.name} không phải file PDF hợp lệ.`);
}

export const bool = (v: unknown) => v === true || v === "true";
export const num = (v: unknown, d: number, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};

export async function gsPdf(dir: string, input: string, output: string, extra: string[]) {
  // -sOutputFile phải đứng trước khối "-c … -f" (nếu có) để Ghostscript mở thiết bị ghi.
  await run("gs", ["-q", "-dNOPAUSE", "-dBATCH", "-dSAFER", "-sDEVICE=pdfwrite", "-dCompatibilityLevel=1.6", `-sOutputFile=${output}`, ...extra, input], { cwd: dir });
}

