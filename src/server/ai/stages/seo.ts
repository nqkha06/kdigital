import "server-only";

import { z } from "zod";

import { docToMarkdown, textOf } from "@/lib/editorial/doc";
import type { SeoSuggestions } from "@/lib/editorial/types";
import { db } from "@/server/db";
import { AiError } from "../errors";
import { briefContext, UNTRUSTED_NOTICE, wrapArticle } from "../guidelines";
import type { JobContext } from "../jobs/context";
import { generateObject } from "../llm";
import { loadSession, updateWorkerColumns } from "../session-store";

/**
 * Stage 5 — SEO & metadata. Mọi đề xuất được hệ thống kiểm tra lại:
 * - Liên kết nội bộ chỉ trỏ tới bài ĐÃ XUẤT BẢN có thật (chọn từ danh sách ứng viên lấy từ DB).
 * - Liên kết ngoài chỉ lấy từ nguồn đã thu thập ở bước nghiên cứu.
 * - Không chấm điểm SEO, không hứa thứ hạng.
 */
const seoSchema = z.object({
  seoTitle: z.string().max(120),
  seoDescription: z.string().max(300),
  slug: z.string().max(120),
  excerpt: z.string().max(400),
  primaryKeyword: z.string().max(120),
  secondaryKeywords: z.array(z.string().max(80)).max(10),
  headingNotes: z.array(z.object({ current: z.string().max(200), suggestion: z.string().max(200), reason: z.string().max(300) })).max(10),
  internalLinks: z.array(z.object({ postId: z.string().max(40), anchorText: z.string().max(120), reason: z.string().max(300) })).max(8),
  externalRefs: z.array(z.object({ sourceId: z.string().max(8), reason: z.string().max(300) })).max(8),
  imageAlts: z.array(z.object({ src: z.string().max(500), alt: z.string().max(200) })).max(10),
  notes: z.array(z.string().max(300)).max(8),
});

/** Bỏ dấu tiếng Việt, tạo slug hợp lệ theo quy tắc của Blog. */
export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/, "");
}

const tokens = (s: string) =>
  new Set(
    slugify(s)
      .split("-")
      .filter((w) => w.length > 2),
  );

/** Chọn bài đã xuất bản liên quan nhất (đơn giản: trùng từ khoá trong tiêu đề/tóm tắt). */
export async function internalLinkCandidates(query: string, excludePostId: string | null, limit = 15) {
  const posts = await db.blogPost.findMany({
    where: { status: "PUBLISHED", ...(excludePostId ? { id: { not: excludePostId } } : {}) },
    select: { id: true, slug: true, title: true, excerpt: true },
    orderBy: { publishedAt: "desc" },
    take: 300,
  });
  const q = tokens(query);
  return posts
    .map((p) => {
      const t = tokens(`${p.title} ${p.excerpt}`);
      let score = 0;
      for (const w of q) if (t.has(w)) score++;
      return { ...p, score };
    })
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export async function runSeo(ctx: JobContext) {
  const sessionId = String(ctx.input.sessionId ?? "");
  const s = await loadSession(sessionId);
  if (!textOf(s.content).trim()) throw new AiError("INPUT_INVALID", { message: "Bài chưa có nội dung để tối ưu SEO." });
  const md = docToMarkdown(s.content);
  const title = s.row.title;

  await ctx.progress(15, "Tìm bài viết liên quan để liên kết nội bộ");
  const headings = md.split("\n").filter((l) => l.startsWith("## ")).join(" ");
  const candidates = await internalLinkCandidates(`${title} ${s.brief.primaryKeyword} ${s.brief.secondaryKeywords.join(" ")} ${headings}`, s.row.postId);
  const sources = (s.research?.sources ?? []).filter((x) => !x.error && !x.suspicious && x.url);
  const images = [...md.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)].map((m) => ({ alt: m[1], src: m[2] }));

  await ctx.progress(35, "Đề xuất metadata");
  const res = await generateObject("seo", seoSchema, {
    ctx,
    schemaName: "seo_suggestions",
    system: `Bạn là chuyên viên SEO nội dung làm việc cùng biên tập viên. Đề xuất phải trung thực với nội dung bài, viết cho người đọc trước. Không hứa hẹn thứ hạng, không đưa điểm số SEO. ${UNTRUSTED_NOTICE}`,
    prompt: [
      briefContext(s.brief),
      `Tiêu đề hiện tại: ${title}`,
      `Bài viết:\n${wrapArticle(md.length > 40_000 ? md.slice(0, 40_000) : md)}`,
      `Bài đã xuất bản có thể liên kết nội bộ (chỉ chọn trong danh sách này, dùng đúng postId):\n${candidates.map((c) => `- postId=${c.id} | ${c.title} | ${c.excerpt.slice(0, 160)}`).join("\n") || "(không có)"}`,
      `Nguồn bên ngoài đã thu thập (chỉ chọn trong danh sách này):\n${sources.map((x) => `- ${x.id} | ${x.title} | ${x.url}`).join("\n") || "(không có)"}`,
      `Ảnh trong bài:\n${images.map((i) => `- src=${i.src} | alt hiện tại="${i.alt}"`).join("\n") || "(không có)"}`,
      `Yêu cầu:
- seoTitle 50–60 ký tự, tự nhiên, có từ khoá chính ở gần đầu nếu hợp lý; seoDescription 140–160 ký tự, nói rõ lợi ích, không nhồi từ khoá.
- slug: ngắn, không dấu, chữ thường, nối bằng "-".
- excerpt: 1–2 câu tóm tắt cho trang danh sách.
- headingNotes: chỉ khi heading mơ hồ, quá dài hoặc lệch cấp.
- internalLinks: anchorText phải là cụm từ CÓ SẴN nguyên văn trong bài; chỉ chọn bài thật sự liên quan.
- externalRefs: nguồn đáng tin nên dẫn trong bài.
- imageAlts: mô tả ngắn, cụ thể nội dung ảnh (không nhồi từ khoá).
- notes: tối đa vài lưu ý quan trọng (vd thiếu từ khoá ở đoạn đầu). Không chấm điểm.`,
    ].join("\n\n"),
  });

  const byId = new Map(candidates.map((c) => [c.id, c]));
  const docText = textOf(s.content).toLowerCase();
  const srcById = new Map(sources.map((x) => [x.id, x]));
  const imageSrcs = new Set(images.map((i) => i.src));
  const suggestions: SeoSuggestions = {
    version: s.row.version,
    seoTitle: res.seoTitle.trim(),
    seoDescription: res.seoDescription.trim(),
    slug: slugify(res.slug || res.seoTitle || title),
    excerpt: res.excerpt.trim(),
    primaryKeyword: res.primaryKeyword.trim(),
    secondaryKeywords: res.secondaryKeywords.map((k) => k.trim()).filter(Boolean),
    headingNotes: res.headingNotes,
    internalLinks: res.internalLinks
      .filter((l) => byId.has(l.postId) && l.anchorText.trim() && docText.includes(l.anchorText.trim().toLowerCase()))
      .map((l) => ({ postId: l.postId, slug: byId.get(l.postId)!.slug, title: byId.get(l.postId)!.title, anchorText: l.anchorText.trim(), reason: l.reason })),
    externalRefs: res.externalRefs
      .filter((r) => srcById.has(r.sourceId.toUpperCase()))
      .map((r) => {
        const src = srcById.get(r.sourceId.toUpperCase())!;
        return { sourceId: src.id, url: src.url, title: src.title, reason: r.reason };
      }),
    imageAlts: res.imageAlts.filter((i) => imageSrcs.has(i.src)),
    notes: res.notes,
    createdAt: new Date().toISOString(),
  };
  await updateWorkerColumns(sessionId, () => ({ seo: suggestions }));
  await ctx.progress(100, "Đã có đề xuất SEO");
  return { internalLinks: suggestions.internalLinks.length, externalRefs: suggestions.externalRefs.length };
}
