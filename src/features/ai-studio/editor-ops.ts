"use client";

import type { Editor, JSONContent } from "@tiptap/react";

import { contentHash, docToMarkdown, inlineToNodes, normalizeLink, splitSections } from "@/lib/editorial/doc";

/**
 * Thao tác trên trình soạn thảo cho các đề xuất AI. Mọi thay đổi đi qua transaction của Tiptap
 * nên Hoàn tác (Ctrl+Z) hoạt động bình thường. Đề xuất chỉ được áp dụng khi đoạn gốc còn nguyên.
 */

/** Vị trí bắt đầu (trong doc ProseMirror) của từng node cấp cao nhất. */
function topLevelOffsets(editor: Editor) {
  const offsets: number[] = [];
  editor.state.doc.forEach((_node, offset) => offsets.push(offset));
  offsets.push(editor.state.doc.content.size);
  return offsets;
}

export function sectionMarkdown(doc: JSONContent, heading: string) {
  const sec = splitSections(doc).find((s) => (heading ? s.heading === heading : s.headingIndex === -1));
  if (!sec) return null;
  const body = sec.headingIndex === -1 ? sec.nodes : sec.nodes.slice(1);
  return { section: sec, markdown: docToMarkdown({ type: "doc", content: body }) };
}

/** Thay phần thân của một section (giữ heading). false nếu section đã bị sửa từ lúc gửi cho AI. */
export function replaceSection(editor: Editor, heading: string, baseHash: string, nodes: JSONContent[]): "ok" | "changed" | "missing" {
  const doc = editor.getJSON();
  const found = sectionMarkdown(doc, heading);
  if (!found) return "missing";
  if (contentHash(found.markdown) !== baseHash) return "changed";
  const offsets = topLevelOffsets(editor);
  const startIndex = found.section.headingIndex === -1 ? found.section.start : found.section.start + 1;
  const from = offsets[startIndex];
  const to = offsets[found.section.end];
  editor.chain().focus().insertContentAt({ from, to }, nodes.length ? nodes : [{ type: "paragraph" }]).run();
  return "ok";
}

/** Nối node vào cuối một section (dùng chèn ảnh sau phần tương ứng). */
export function appendToSection(editor: Editor, heading: string, nodes: JSONContent[]) {
  const doc = editor.getJSON();
  const sec = heading ? splitSections(doc).find((s) => s.heading === heading) : null;
  const offsets = topLevelOffsets(editor);
  const at = sec ? offsets[sec.end] : editor.state.selection.to;
  editor.chain().focus().insertContentAt(at, nodes).run();
}

/** Tìm đoạn văn bản (nằm gọn trong một khối) trong tài liệu. */
export function findText(editor: Editor, needle: string): { from: number; to: number } | null {
  const target = needle.replace(/\s+/g, " ").trim();
  if (!target) return null;
  let hit: { from: number; to: number } | null = null;
  editor.state.doc.descendants((node, pos) => {
    if (hit) return false;
    if (!node.isTextblock) return true;
    const text = node.textContent;
    const i = text.indexOf(target);
    if (i !== -1) hit = { from: pos + 1 + i, to: pos + 1 + i + target.length };
    return false;
  });
  return hit;
}

export function selectAndReveal(editor: Editor, range: { from: number; to: number }) {
  editor.chain().focus().setTextSelection(range).scrollIntoView().run();
}

/** Link có trong đoạn markdown — chỉ những link này được giữ khi thay bằng văn bản AI. */
export function linksIn(markdown: string) {
  const set = new Set<string>();
  for (const m of markdown.matchAll(/\]\(([^)\s]+)\)/g)) {
    const n = normalizeLink(m[1]);
    if (n) set.add(n);
  }
  return set;
}

/** Văn bản (inline markdown) → node để chèn: một đoạn → node inline; nhiều đoạn → paragraph. */
export function markdownToInsert(md: string, allowed: ReadonlySet<string>): JSONContent[] {
  const parts = md
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length <= 1) return inlineToNodes(parts[0] ?? "", allowed);
  return parts.map((p) => ({ type: "paragraph", content: inlineToNodes(p, allowed) }));
}

/** Thay vùng chọn đã gửi cho AI, chỉ khi chữ trong vùng đó chưa đổi. */
export function replaceRange(editor: Editor, range: { from: number; to: number }, originalText: string, nodes: JSONContent[]): "ok" | "changed" {
  const size = editor.state.doc.content.size;
  const current = range.to <= size ? editor.state.doc.textBetween(range.from, range.to, "\n\n") : null;
  let target = range;
  if (current !== originalText) {
    const found = findText(editor, originalText);
    if (!found) return "changed";
    target = found;
  }
  editor.chain().focus().insertContentAt(target, nodes).run();
  return "ok";
}

/** Markdown của vùng chọn (giữ đậm/nghiêng/link) để gửi cho trợ lý AI. */
export function selectionMarkdown(editor: Editor, from: number, to: number) {
  const slice = editor.state.doc.slice(from, to).content.toJSON() as JSONContent[] | null;
  const nodes = (slice ?? []).map((n) => (n.type === "text" ? { type: "paragraph", content: [n] } : n));
  const hasInlineOnly = (slice ?? []).every((n) => n.type === "text" || n.type === "hardBreak");
  return docToMarkdown({ type: "doc", content: hasInlineOnly ? [{ type: "paragraph", content: slice ?? [] }] : nodes });
}

/** Ngữ cảnh: đoạn chứa vùng chọn và hai đoạn kề. */
export function contextAround(editor: Editor, pos: number) {
  const doc = editor.getJSON();
  const offsets = topLevelOffsets(editor);
  let idx = offsets.findIndex((o, i) => pos >= o && pos < offsets[i + 1]);
  if (idx < 0) idx = 0;
  const nodes = (doc.content ?? []).slice(Math.max(0, idx - 1), idx + 2);
  return docToMarkdown({ type: "doc", content: nodes }).slice(0, 3000);
}
