import type { JSONContent } from "@tiptap/core";

import { headingsOf, splitSections, textOf, wordCount } from "./doc";
import { CLICHE_PHRASES, STYLE_LIMITS } from "./style-rules";

/**
 * Kiểm tra biên tập "cứng" (không cần AI): chạy ngay trên trình duyệt khi soạn và trong bước Review.
 * Kết quả chỉ là gợi ý — không tự sửa bài.
 */
export type IssueSeverity = "info" | "warn" | "error";
export type IssueKind =
  | "cliche"
  | "not_only_but_also"
  | "rhetorical"
  | "emoji"
  | "keyword_stuffing"
  | "keyword_missing"
  | "heading_length"
  | "long_paragraph"
  | "duplicate"
  | "list_overuse"
  | "needs_source"
  | "structure"
  | "coherence"
  | "spelling"
  | "unverified"
  | "repetition"
  | "tone"
  | "other";

export interface EditorialIssue {
  id: string;
  kind: IssueKind;
  severity: IssueSeverity;
  message: string;
  /** Trích đoạn nguyên văn trong bài (để tìm và đánh dấu). */
  excerpt: string;
  /** Câu thay thế đề xuất (chỉ áp dụng khi đoạn gốc còn nguyên). */
  replacement: string;
  source: "lint" | "ai";
}

const norm = (s: string) => s.toLowerCase().normalize("NFC").replace(/\s+/g, " ").trim();

function sentencesOf(text: string): string[] {
  return text
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

const EMOJI = /\p{Extended_Pictographic}/u;
const NUMERIC_CLAIM = /(\d[\d.,]*\s?%|\d[\d.,]*\s?(triệu|tỷ|nghìn|ngàn|million|billion|lần)\b|(năm|year)\s(19|20)\d{2}.*\d)/i;

function hasLink(node: JSONContent): boolean {
  if (node.marks?.some((m) => m.type === "link")) return true;
  return (node.content ?? []).some(hasLink);
}

function countOccurrences(haystack: string, needle: string) {
  if (!needle) return 0;
  let count = 0;
  let i = haystack.indexOf(needle);
  while (i !== -1) {
    count++;
    i = haystack.indexOf(needle, i + needle.length);
  }
  return count;
}

export function lintDoc(doc: JSONContent, opts: { primaryKeyword?: string; language?: "vi" | "en" } = {}): EditorialIssue[] {
  const issues: EditorialIssue[] = [];
  let n = 0;
  const add = (i: Omit<EditorialIssue, "id" | "source" | "replacement"> & { replacement?: string }) =>
    issues.push({ replacement: "", ...i, id: `lint-${++n}`, source: "lint" });

  const nodes = doc.content ?? [];
  const fullText = textOf(doc);
  const lower = norm(fullText);
  const words = wordCount(doc);

  // 1. Cụm từ sáo rỗng.
  for (const c of CLICHE_PHRASES) {
    const idx = lower.indexOf(c.phrase);
    if (idx !== -1) {
      add({ kind: "cliche", severity: "warn", message: `Cụm từ sáo rỗng: “${c.phrase}”. Nói thẳng điều cụ thể thay vì câu mở chung chung.`, excerpt: excerptAround(fullText, c.phrase) });
    }
  }

  // 2. "không chỉ … mà còn".
  const notOnly = (lower.match(/không chỉ\b[^.!?]{0,120}\bmà còn/g) ?? []).length + (lower.match(/not only\b[^.!?]{0,120}\bbut also/g) ?? []).length;
  if (notOnly > STYLE_LIMITS.notOnlyButAlso) {
    add({ kind: "not_only_but_also", severity: "warn", message: `Cấu trúc “không chỉ… mà còn” xuất hiện ${notOnly} lần. Giữ tối đa ${STYLE_LIMITS.notOnlyButAlso}.`, excerpt: "" });
  }

  // 3. Câu hỏi tu từ trong thân bài (không tính heading).
  const bodyText = nodes.filter((x) => x.type !== "heading").map(textOf).join("\n");
  const questions = sentencesOf(bodyText).filter((s) => s.endsWith("?"));
  if (questions.length > STYLE_LIMITS.rhetoricalQuestions) {
    add({ kind: "rhetorical", severity: "info", message: `Có ${questions.length} câu hỏi trong thân bài. Lạm dụng câu hỏi tu từ làm bài kém tự nhiên.`, excerpt: questions[0] });
  }

  // 4. Emoji.
  if (EMOJI.test(fullText)) add({ kind: "emoji", severity: "info", message: "Bài có emoji. Bỏ đi trừ khi thật sự cần cho văn phong thương hiệu.", excerpt: "" });

  // 5. Từ khoá.
  const kw = norm(opts.primaryKeyword ?? "");
  if (kw && words > 0) {
    const count = countOccurrences(lower, kw);
    const density = (count * kw.split(" ").length * 100) / words;
    if (count === 0) add({ kind: "keyword_missing", severity: "info", message: `Chưa thấy từ khoá chính “${opts.primaryKeyword}” trong bài.`, excerpt: "" });
    else if (density > STYLE_LIMITS.keywordDensityPct) {
      add({ kind: "keyword_stuffing", severity: "warn", message: `Từ khoá chính lặp ${count} lần (~${density.toFixed(1)}% số từ). Dùng từ đồng nghĩa hoặc diễn đạt tự nhiên hơn.`, excerpt: "" });
    }
  }

  // 6. Heading quá dài, cấu trúc heading.
  const heads = headingsOf(doc);
  for (const h of heads) {
    if (h.text.length > STYLE_LIMITS.headingChars) add({ kind: "heading_length", severity: "info", message: `Tiêu đề phần dài ${h.text.length} ký tự. Nên dưới ${STYLE_LIMITS.headingChars}.`, excerpt: h.text });
  }
  if (words > 400 && !heads.some((h) => h.level === 2)) add({ kind: "structure", severity: "warn", message: "Bài dài nhưng chưa có tiêu đề H2 nào.", excerpt: "" });
  const firstH3 = heads.findIndex((h) => h.level === 3);
  const firstH2 = heads.findIndex((h) => h.level === 2);
  if (firstH3 !== -1 && (firstH2 === -1 || firstH3 < firstH2)) add({ kind: "structure", severity: "info", message: "Có H3 đứng trước mọi H2 — kiểm tra lại cấp tiêu đề.", excerpt: heads[firstH3].text });

  // 7. Đoạn dài, số liệu chưa có nguồn.
  for (const node of nodes) {
    if (node.type !== "paragraph") continue;
    const t = textOf(node);
    const w = t.split(/\s+/).filter(Boolean).length;
    if (w > STYLE_LIMITS.paragraphWords) add({ kind: "long_paragraph", severity: "info", message: `Đoạn văn ${w} từ — cân nhắc tách đôi.`, excerpt: t.slice(0, 120) });
    if (NUMERIC_CLAIM.test(t) && !hasLink(node)) {
      const s = sentencesOf(t).find((x) => NUMERIC_CLAIM.test(x)) ?? t;
      add({ kind: "needs_source", severity: "warn", message: "Câu có số liệu nhưng không kèm nguồn. Xác minh và thêm liên kết nguồn, hoặc bỏ số liệu.", excerpt: s.slice(0, 300) });
    }
  }

  // 8. Câu trùng lặp.
  const seen = new Map<string, number>();
  for (const s of sentencesOf(bodyText)) {
    const k = norm(s);
    if (k.length < 40) continue;
    seen.set(k, (seen.get(k) ?? 0) + 1);
  }
  for (const [k, c] of seen) {
    if (c > 1) add({ kind: "duplicate", severity: "warn", message: `Câu lặp lại ${c} lần.`, excerpt: findOriginal(bodyText, k) });
  }

  // 9. Lạm dụng danh sách.
  const sections = splitSections(doc).filter((s) => s.headingIndex !== -1);
  if (sections.length >= 3) {
    const withLists = sections.filter((s) => s.nodes.some((x) => x.type === "bulletList" || x.type === "orderedList")).length;
    if (withLists / sections.length > STYLE_LIMITS.listSectionRatio) {
      add({ kind: "list_overuse", severity: "info", message: `${withLists}/${sections.length} phần dùng danh sách gạch đầu dòng. Viết thành đoạn văn ở những phần cần giải thích.`, excerpt: "" });
    }
  }

  return issues;
}

function excerptAround(text: string, phrase: string) {
  const i = text.toLowerCase().indexOf(phrase);
  if (i === -1) return phrase;
  return text.slice(i, i + phrase.length);
}

function findOriginal(text: string, normalized: string) {
  return sentencesOf(text).find((s) => norm(s) === normalized) ?? normalized;
}
