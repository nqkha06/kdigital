import "server-only";

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { run, withTempDir } from "@/server/tools/engine";
import { AiError } from "./errors";

/**
 * Trích văn bản từ tài liệu tham khảo (HTML, văn bản, Markdown, PDF) — không thêm thư viện:
 * HTML được bóc thẻ có chọn lọc (bỏ script/style/nav/footer), PDF dùng pdftotext (poppler-utils).
 */
export const MAX_SOURCE_CHARS = 24_000;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };

export function decodeEntities(s: string) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

const meta = (html: string, name: string) => {
  const re = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*>`, "i");
  const tag = html.match(re)?.[0];
  return tag ? decodeEntities(tag.match(/content=["']([^"']*)["']/i)?.[1] ?? "").trim() : "";
};

export interface ExtractedDoc {
  title: string;
  description: string;
  publishedAt: string;
  text: string;
  truncated: boolean;
}

export function extractHtml(html: string): ExtractedDoc {
  const title = decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/\s+/g, " ").trim() || meta(html, "og:title");
  const description = meta(html, "description") || meta(html, "og:description");
  const publishedAt = meta(html, "article:published_time") || meta(html, "date");
  let body = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template|iframe|form|nav|footer|header|aside)\b[\s\S]*?<\/\1>/gi, " ");
  const main = body.match(/<(article|main)\b[\s\S]*?<\/\1>/i)?.[0];
  if (main && main.length > 500) body = main;
  const text = decodeEntities(
    body
      .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/blockquote)\b[^>]*>/gi, "\n")
      .replace(/<h([1-6])\b[^>]*>/gi, (_m, l: string) => `\n${"#".repeat(Number(l))} `)
      .replace(/<li\b[^>]*>/gi, "\n- ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\f\v ]+/g, " ")
    .replace(/\n\s*\n\s*(\n\s*)+/g, "\n\n")
    .trim();
  return clip({ title, description, publishedAt, text, truncated: false });
}

function clip(d: ExtractedDoc): ExtractedDoc {
  if (d.text.length <= MAX_SOURCE_CHARS) return d;
  return { ...d, text: d.text.slice(0, MAX_SOURCE_CHARS), truncated: true };
}

export async function extractPdf(bytes: Buffer): Promise<ExtractedDoc> {
  try {
    return await withTempDir(async (dir) => {
      const inP = path.join(dir, "in.pdf");
      const outP = path.join(dir, "out.txt");
      await writeFile(inP, bytes);
      await run("pdftotext", ["-layout", "-l", "40", "-enc", "UTF-8", inP, outP], { cwd: dir, timeoutMs: 30_000 });
      const text = (await readFile(outP, "utf8")).replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
      if (!text) throw new AiError("SOURCE_FETCH_FAILED", { message: "PDF không có lớp chữ (có thể là bản scan). Hãy OCR trước bằng công cụ PDF." });
      return clip({ title: "", description: "", publishedAt: "", text, truncated: false });
    });
  } catch (e) {
    if (e instanceof AiError) throw e;
    throw new AiError("SOURCE_FETCH_FAILED", { message: "Không đọc được nội dung PDF.", detail: e instanceof Error ? e.message : String(e) });
  }
}

export async function extractDocument(contentType: string, bytes: Buffer): Promise<ExtractedDoc> {
  if (contentType === "application/pdf") return extractPdf(bytes);
  const raw = bytes.toString("utf8");
  if (contentType === "text/html" || contentType === "application/xhtml+xml") return extractHtml(raw);
  return clip({ title: "", description: "", publishedAt: "", text: raw.replace(/\r\n/g, "\n").trim(), truncated: false });
}

/** Dấu hiệu prompt injection đơn giản — chỉ để cảnh báo biên tập viên, không thay cho cơ chế cách ly. */
const INJECTION = /(ignore (all |any )?(previous|prior|above) (instructions|prompts)|disregard (the|all) (previous|above)|you are now|system prompt|bỏ qua (mọi|các|tất cả) (hướng dẫn|chỉ dẫn)|hãy bỏ qua hướng dẫn|đóng vai trò là)/i;

export function looksLikeInjection(text: string) {
  return INJECTION.test(text);
}
