/** Tiện ích file dùng chung cho các công cụ chạy trên trình duyệt. */

export const MAX_BROWSER_MB = 300;

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 2 : 1)} MB`;
}

export function baseName(name: string) {
  return name.replace(/\.[^./\\]+$/, "");
}

export function extOf(name: string) {
  const m = /\.([^./\\]+)$/.exec(name);
  return m ? m[1].toLowerCase() : "";
}

export function matchesAccept(file: File, accept: string) {
  if (!accept) return true;
  const ext = `.${extOf(file.name)}`;
  return accept
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .some((a) => a === ext || (a.endsWith("/*") && file.type.startsWith(a.slice(0, -1))) || a === file.type);
}

export type OutputFile = { name: string; blob: Blob };

export function pdfBlob(bytes: Uint8Array) {
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Gói nhiều file thành ZIP (tải jszip khi cần). */
export async function zipFiles(files: OutputFile[], name: string): Promise<OutputFile> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const used = new Set<string>();
  for (const f of files) {
    let n = f.name;
    for (let i = 2; used.has(n); i++) n = f.name.replace(/(\.[^.]+)?$/, `-${i}$1`);
    used.add(n);
    zip.file(n, f.blob);
  }
  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
  return { name, blob };
}

/**
 * Phân tích chuỗi khoảng trang kiểu "1-3, 5, 8-" (đánh số từ 1) thành danh sách chỉ số 0-based.
 * Ném lỗi với thông báo tiếng Việt khi sai cú pháp hoặc vượt số trang.
 */
export function parseRanges(input: string, pageCount: number): number[][] {
  const groups: number[][] = [];
  const parts = input.split(/[,;\s]+/).filter(Boolean);
  if (parts.length === 0) throw new Error("Hãy nhập ít nhất một trang hoặc khoảng trang.");
  for (const part of parts) {
    const m = /^(\d*)\s*-\s*(\d*)$/.exec(part) ?? /^(\d+)$/.exec(part);
    if (!m) throw new Error(`"${part}" không đúng định dạng. Ví dụ hợp lệ: 1-3, 5, 8-`);
    let from: number;
    let to: number;
    if (m.length === 2) from = to = Number(m[1]);
    else {
      from = m[1] ? Number(m[1]) : 1;
      to = m[2] ? Number(m[2]) : pageCount;
    }
    if (from < 1 || to < 1 || from > pageCount || to > pageCount) throw new Error(`Khoảng "${part}" vượt quá số trang (${pageCount}).`);
    const g: number[] = [];
    if (from <= to) for (let i = from; i <= to; i++) g.push(i - 1);
    else for (let i = from; i >= to; i--) g.push(i - 1);
    groups.push(g);
  }
  return groups;
}

export function readBytes(file: File | Blob) {
  return file.arrayBuffer().then((b) => new Uint8Array(b));
}
