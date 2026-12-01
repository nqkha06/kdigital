import "server-only";

import { generateHTML } from "@tiptap/html/server";
import type { JSONContent } from "@tiptap/core";

import { editorExtensions } from "@/lib/tiptap/extensions";

const SAFE_URL = /^(https?:\/\/|mailto:|tel:)/i;
const isSafeUrl = (u: unknown, allowContact = false) =>
  typeof u === "string" && ((u.startsWith("/") && !u.startsWith("//")) || (allowContact ? SAFE_URL.test(u) : /^https?:\/\//i.test(u)));

/**
 * Lọc tài liệu trước khi render: bỏ ảnh có src không an toàn, bỏ link có href không an toàn.
 * (Lớp bảo vệ thứ hai, bên cạnh danh sách node/mark cố định của Tiptap.)
 */
function sanitizeDoc(node: JSONContent): JSONContent | null {
  if (node.type === "image" && !isSafeUrl(node.attrs?.src)) return null;
  const marks = node.marks?.filter((m) => m.type !== "link" || isSafeUrl(m.attrs?.href, true));
  const content = node.content?.map(sanitizeDoc).filter((n): n is JSONContent => n !== null);
  return { ...node, ...(marks ? { marks } : {}), ...(content ? { content } : {}) };
}

/** Sinh HTML từ tài liệu Tiptap. Chỉ node/mark đã khai báo mới được xuất ra. */
export function renderPostHtml(doc: JSONContent) {
  return generateHTML(sanitizeDoc(doc) ?? { type: "doc", content: [] }, editorExtensions);
}

/** Ước tính số phút đọc (~220 từ/phút). */
export function readingMinutesOf(doc: JSONContent) {
  let words = 0;
  const walk = (n: JSONContent) => {
    if (n.text) words += n.text.trim().split(/\s+/).filter(Boolean).length;
    n.content?.forEach(walk);
  };
  walk(doc);
  return Math.max(1, Math.round(words / 220));
}
