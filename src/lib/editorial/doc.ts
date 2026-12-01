import type { JSONContent } from "@tiptap/core";

/**
 * Tiện ích xử lý tài liệu Tiptap cho Editorial Studio (dùng chung client/server, không phụ thuộc DOM).
 * AI không bao giờ trả HTML: nó trả các "block" có cấu trúc, được chuyển thành node Tiptap ở đây
 * với danh sách link được phép — model không thể chèn link tuỳ ý hay mã HTML.
 */
export type Doc = JSONContent & { type: "doc" };

export const emptyDoc = (): Doc => ({ type: "doc", content: [] });

export function isDoc(v: unknown): v is Doc {
  return !!v && typeof v === "object" && (v as JSONContent).type === "doc";
}

export function textOf(node: JSONContent | undefined): string {
  if (!node) return "";
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  return (node.content ?? []).map(textOf).join(node.type === "doc" || node.type === "bulletList" || node.type === "orderedList" ? "\n" : "");
}

export function wordCount(doc: JSONContent): number {
  return textOf(doc).split(/\s+/).filter(Boolean).length;
}

export interface DocSection {
  /** Chỉ số node H2 trong doc.content; -1 = phần mở đầu trước H2 đầu tiên. */
  headingIndex: number;
  heading: string;
  /** Vị trí [start, end) trong doc.content (gồm cả node heading). */
  start: number;
  end: number;
  nodes: JSONContent[];
}

/** Chia bài theo H2. Phần trước H2 đầu tiên là "Mở bài". */
export function splitSections(doc: JSONContent): DocSection[] {
  const nodes = doc.content ?? [];
  const out: DocSection[] = [];
  let current: DocSection = { headingIndex: -1, heading: "", start: 0, end: 0, nodes: [] };
  nodes.forEach((n, i) => {
    if (n.type === "heading" && n.attrs?.level === 2) {
      current.end = i;
      if (current.nodes.length || current.headingIndex !== -1) out.push(current);
      current = { headingIndex: i, heading: textOf(n).trim(), start: i, end: i + 1, nodes: [n] };
    } else {
      current.nodes.push(n);
    }
  });
  current.end = nodes.length;
  if (current.nodes.length || current.headingIndex !== -1) out.push(current);
  return out;
}

export function headingsOf(doc: JSONContent): { level: 2 | 3; text: string; index: number }[] {
  return (doc.content ?? [])
    .map((n, index) => ({ n, index }))
    .filter(({ n }) => n.type === "heading" && (n.attrs?.level === 2 || n.attrs?.level === 3))
    .map(({ n, index }) => ({ level: n.attrs!.level as 2 | 3, text: textOf(n).trim(), index }));
}

/* ------------------------------------------------------------- Tiptap → Markdown */

function inlineMd(nodes: JSONContent[] | undefined): string {
  return (nodes ?? [])
    .map((n) => {
      if (n.type === "hardBreak") return "\n";
      if (n.type !== "text") return textOf(n);
      let t = n.text ?? "";
      for (const m of n.marks ?? []) {
        if (m.type === "bold") t = `**${t}**`;
        else if (m.type === "italic") t = `*${t}*`;
        else if (m.type === "link" && typeof m.attrs?.href === "string") t = `[${t}](${m.attrs.href})`;
      }
      return t;
    })
    .join("");
}

function blockMd(n: JSONContent, depth = 0): string {
  switch (n.type) {
    case "heading":
      return `${"#".repeat(Number(n.attrs?.level ?? 2))} ${inlineMd(n.content)}`;
    case "paragraph":
      return inlineMd(n.content);
    case "bulletList":
    case "orderedList":
      return (n.content ?? [])
        .map((li, i) => `${"  ".repeat(depth)}${n.type === "orderedList" ? `${i + 1}.` : "-"} ${(li.content ?? []).map((c) => blockMd(c, depth + 1)).join("\n")}`)
        .join("\n");
    case "blockquote":
      return (n.content ?? []).map((c) => `> ${blockMd(c)}`).join("\n");
    case "image":
      return `![${String(n.attrs?.alt ?? "")}](${String(n.attrs?.src ?? "")})`;
    case "horizontalRule":
      return "---";
    default:
      return textOf(n);
  }
}

/** Markdown gọn để đưa bài cho AI đọc (biên tập, SEO, ảnh…). */
export function docToMarkdown(doc: JSONContent): string {
  return (doc.content ?? []).map((n) => blockMd(n)).filter((s) => s.trim()).join("\n\n");
}

/* ------------------------------------------------------------- AI blocks → Tiptap */

export interface AiBlock {
  type: "paragraph" | "heading3" | "bullets" | "numbered" | "quote";
  text: string;
  items: string[];
}

/**
 * Inline markdown tối giản: **đậm**, *nghiêng*, [chữ](url).
 * Link chỉ giữ lại khi url nằm trong `allowedLinks` (đường dẫn nội bộ có thật hoặc nguồn đã thu thập);
 * ngược lại chỉ giữ phần chữ.
 */
export function inlineToNodes(src: string, allowedLinks: ReadonlySet<string>): JSONContent[] {
  const out: JSONContent[] = [];
  const re = /\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  const push = (text: string, marks?: JSONContent["marks"]) => {
    if (!text) return;
    out.push(marks && marks.length ? { type: "text", text, marks } : { type: "text", text });
  };
  while ((m = re.exec(src))) {
    push(src.slice(last, m.index));
    if (m[1] !== undefined) push(m[1], [{ type: "bold" }]);
    else if (m[2] !== undefined) push(m[2], [{ type: "italic" }]);
    else {
      const href = normalizeLink(m[4]);
      push(m[3], href && allowedLinks.has(href) ? [{ type: "link", attrs: { href } }] : undefined);
    }
    last = m.index + m[0].length;
  }
  push(src.slice(last));
  return out;
}

export function normalizeLink(href: string): string | null {
  const h = href.trim();
  if (h.startsWith("/") && !h.startsWith("//")) return h.replace(/[#?].*$/, "");
  try {
    const u = new URL(h);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

const paragraph = (text: string, links: ReadonlySet<string>): JSONContent => {
  const content = inlineToNodes(text.trim(), links);
  return content.length ? { type: "paragraph", content } : { type: "paragraph" };
};

/** Chuyển block AI thành node Tiptap. Bỏ block rỗng; tiêu đề H3 không được chứa link/định dạng. */
export function blocksToNodes(blocks: AiBlock[], allowedLinks: ReadonlySet<string>): JSONContent[] {
  const nodes: JSONContent[] = [];
  for (const b of blocks) {
    const text = b.text.trim();
    switch (b.type) {
      case "heading3":
        if (text) nodes.push({ type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: text.replace(/[*_#]/g, "").slice(0, 160) }] });
        break;
      case "bullets":
      case "numbered": {
        const items = b.items.map((i) => i.trim()).filter(Boolean);
        if (!items.length) break;
        nodes.push({
          type: b.type === "bullets" ? "bulletList" : "orderedList",
          ...(b.type === "numbered" ? { attrs: { start: 1 } } : {}),
          content: items.map((i) => ({ type: "listItem", content: [paragraph(i, allowedLinks)] })),
        });
        break;
      }
      case "quote":
        if (text) nodes.push({ type: "blockquote", content: [paragraph(text, allowedLinks)] });
        break;
      default:
        if (text) {
          // Model đôi khi gộp nhiều đoạn trong một block — tách theo dòng trống.
          for (const part of text.split(/\n{2,}/)) if (part.trim()) nodes.push(paragraph(part, allowedLinks));
        }
    }
  }
  return nodes;
}

export const h2 = (text: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: text.slice(0, 160) }] });

/* ------------------------------------------------------------- Dàn ý */

export interface OutlineSection {
  id: string;
  heading: string;
  /** Ý chính phần này phải truyền tải. */
  points: string[];
  subheadings: string[];
  /** Nguồn (S1, S2…) nên dùng cho phần này. */
  sourceIds: string[];
}

export interface Outline {
  title: string;
  angle: string;
  sections: OutlineSection[];
}

/** Đọc dàn ý dạng markdown/văn bản: "## H2", "### H3", "- ý", hoặc dòng thường = H2. */
export function parseOutlineText(text: string): Outline {
  const lines = text.split(/\r?\n/).map((l) => l.trimEnd());
  let title = "";
  const sections: OutlineSection[] = [];
  let current: OutlineSection | null = null;
  const id = () => `s${sections.length + 1}`;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(#{1,3})\s+(.*)$/);
    if (m) {
      const level = m[1].length;
      const text = m[2].trim();
      if (level === 1 && !title) title = text;
      else if (level === 3 && current) current.subheadings.push(text);
      else {
        current = { id: id(), heading: text, points: [], subheadings: [], sourceIds: [] };
        sections.push(current);
      }
      continue;
    }
    const bullet = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (bullet && current) {
      current.points.push(bullet[1].trim());
      continue;
    }
    if (/^\s{2,}/.test(raw) && current) {
      current.points.push(line);
      continue;
    }
    current = { id: id(), heading: line.replace(/^\d+[.)]\s*/, ""), points: [], subheadings: [], sourceIds: [] };
    sections.push(current);
  }
  return { title, angle: "", sections: sections.slice(0, 20) };
}

/** Hash nhanh (FNV-1a 32-bit) của văn bản đã chuẩn hoá khoảng trắng — so sánh "section còn nguyên không". */
export function contentHash(s: string): string {
  const t = s.replace(/\s+/g, " ").trim();
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0") + t.length.toString(16);
}
