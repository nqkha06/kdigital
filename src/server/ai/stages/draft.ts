import "server-only";

import type { JSONContent } from "@tiptap/core";
import { z } from "zod";

import { lengthOptions } from "@/lib/editorial/brief";
import { blocksToNodes, contentHash, docToMarkdown, h2, splitSections, textOf, type Outline } from "@/lib/editorial/doc";
import type { DraftProgress, DraftResult, SectionResult } from "@/lib/editorial/types";
import { db } from "@/server/db";
import { AiError } from "../errors";
import { briefContext, EDITORIAL_GUIDELINES, UNTRUSTED_NOTICE, wrapArticle } from "../guidelines";
import type { JobContext } from "../jobs/context";
import { generateObject } from "../llm";
import { loadSession } from "../session-store";
import { aiBlockSchema, BLOCK_FORMAT_NOTE, categoryName, claimSchema, researchDigest, resolveSourceMarkers } from "./common";

/**
 * Stage 3 — Viết bản nháp theo từng phần của dàn ý đã duyệt.
 * Mỗi phần là một lần gọi riêng (giữ ngữ cảnh bằng nội dung các phần trước), lưu checkpoint sau
 * mỗi phần để retry không phải trả tiền viết lại phần đã xong.
 * Kết quả là đề xuất: client hỏi người dùng trước khi thay nội dung đang có.
 */
const sectionSchema = z.object({
  lead: z.array(aiBlockSchema).max(4),
  blocks: z.array(aiBlockSchema).min(1).max(40),
  claimsToVerify: z.array(claimSchema).max(10),
});

function toNodes(blocks: z.infer<typeof aiBlockSchema>[], links: Map<string, string>, lang: "vi" | "en") {
  const label = lang === "en" ? "source" : "nguồn";
  const allowed = new Set(links.values());
  return blocksToNodes(
    blocks.map((b) => ({ ...b, text: resolveSourceMarkers(b.text, links, label), items: b.items.map((i) => resolveSourceMarkers(i, links, label)) })),
    allowed,
  );
}

/** Rút gọn phần đã viết để làm ngữ cảnh (giới hạn ký tự, ưu tiên phần gần nhất). */
function priorContext(sections: DraftProgress["sections"], lead: JSONContent[]) {
  const md = [docToMarkdown({ type: "doc", content: lead }), ...sections.map((s) => `## ${s.heading}\n${docToMarkdown({ type: "doc", content: s.nodes })}`)].join("\n\n");
  return md.length > 9000 ? `…${md.slice(-9000)}` : md;
}

export async function runDraft(ctx: JobContext): Promise<DraftResult> {
  const sessionId = String(ctx.input.sessionId ?? "");
  const op = (ctx.input.op as DraftResult["op"]) ?? "write";
  const s = await loadSession(sessionId);
  const lang = s.brief.language;
  const cat = await categoryName(s.brief.categoryId);

  if (op === "write") {
    const outline = ctx.input.outline as Outline | undefined;
    if (!outline?.sections?.length) throw new AiError("INPUT_INVALID", { message: "Cần duyệt dàn ý trước khi viết." });

    // Tiếp tục từ checkpoint (retry của chính job này, hoặc job lỗi trước đó).
    let progress: DraftProgress & { lead?: JSONContent[] } = { sections: [] };
    const fromSelf = ctx.job.result as (DraftProgress & { lead?: JSONContent[] }) | null;
    if (fromSelf?.sections?.length) progress = fromSelf;
    else if (typeof ctx.input.resumeFromJobId === "string") {
      const prev = await db.aiJob.findUnique({ where: { id: ctx.input.resumeFromJobId }, select: { result: true, sessionId: true } });
      const r = prev?.sessionId === sessionId ? (prev.result as (DraftProgress & { lead?: JSONContent[] }) | null) : null;
      if (r?.sections?.length) progress = r;
    }
    const done = new Map(progress.sections.map((x) => [x.id, x]));
    let lead: JSONContent[] = progress.lead ?? [];
    const total = outline.sections.length;
    const [minW, maxW] = lengthOptions[s.brief.length].words;
    const perSection = Math.round((minW + maxW) / 2 / total);

    for (const [i, sec] of outline.sections.entries()) {
      if (done.has(sec.id) && done.get(sec.id)!.heading === sec.heading) continue;
      await ctx.progress(5 + (i / total) * 90, `Viết phần ${i + 1}/${total}: ${sec.heading}`);
      const digest = researchDigest(s.research, { sourceIds: sec.sourceIds.length ? sec.sourceIds : undefined, perSource: 2500, total: 12_000 });
      const written = outline.sections.filter((x) => done.has(x.id)).map((x) => done.get(x.id)!);
      const isFirst = i === 0 && lead.length === 0;
      const res = await generateObject("draft", sectionSchema, {
        ctx,
        schemaName: "article_section",
        system: `${EDITORIAL_GUIDELINES}\n\n${UNTRUSTED_NOTICE}\n\n${BLOCK_FORMAT_NOTE}`,
        prompt: [
          `Bài: "${outline.title}"${outline.angle ? `\nGóc tiếp cận: ${outline.angle}` : ""}\n${briefContext(s.brief, { categoryName: cat })}`,
          `Dàn ý toàn bài:\n${outline.sections.map((x, j) => `${j + 1}. ${x.heading}${x.points.length ? ` — ${x.points.join("; ")}` : ""}`).join("\n")}`,
          `Nghiên cứu cho phần này:\n${digest.text}`,
          written.length ? `Các phần đã viết (giữ mạch, KHÔNG lặp lại ý/ví dụ đã dùng):\n${priorContext(written, lead)}` : "",
          `Liên kết được phép: ${digest.links.size ? [...digest.links.entries()].map(([id, u]) => `${id}=${u}`).join(", ") : "không có"}`,
          `Viết phần ${i + 1}: "${sec.heading}" (khoảng ${perSection} từ).
Ý phải có: ${sec.points.length ? sec.points.join("; ") : "theo tiêu đề phần"}.
${sec.subheadings.length ? `Dùng các H3: ${sec.subheadings.join(" | ")}.` : "Chỉ dùng H3 nếu thật sự cần."}
- blocks: nội dung phần này, KHÔNG lặp lại tiêu đề H2.
- lead: ${isFirst ? "2–3 đoạn mở đầu cho cả bài (đi thẳng vào vấn đề, nêu người đọc sẽ nhận được gì), đặt trước H2 đầu tiên" : "để mảng rỗng"}.
- claimsToVerify: các câu có số liệu/khẳng định cụ thể mà nguồn không xác nhận rõ (trích nguyên văn).${i === total - 1 && s.brief.cta ? `\n- Đây là phần cuối: lồng lời kêu gọi hành động tự nhiên: ${s.brief.cta}` : ""}`,
        ]
          .filter(Boolean)
          .join("\n\n"),
      });
      if (isFirst) lead = toNodes(res.lead, digest.links, lang);
      done.set(sec.id, { id: sec.id, heading: sec.heading, nodes: toNodes(res.blocks, digest.links, lang), claims: res.claimsToVerify });
      progress = { lead, sections: outline.sections.filter((x) => done.has(x.id)).map((x) => done.get(x.id)!) };
      await ctx.checkpoint(progress);
    }

    const content: JSONContent[] = [...lead];
    const claims: DraftResult["claimsToVerify"] = [];
    for (const sec of outline.sections) {
      const d = done.get(sec.id)!;
      content.push(h2(sec.heading), ...d.nodes);
      for (const c of d.claims) claims.push({ section: sec.heading, ...c });
    }
    await ctx.progress(100, "Đã viết xong bản nháp");
    return { op, doc: { type: "doc", content }, claimsToVerify: claims };
  }

  // Viết lại / cải thiện toàn bài: xử lý từng phần của nội dung hiện có.
  const sections = splitSections(s.content);
  if (!sections.length || !textOf(s.content).trim()) throw new AiError("INPUT_INVALID", { message: "Bài chưa có nội dung để xử lý." });
  const out: JSONContent[] = [];
  const claims: DraftResult["claimsToVerify"] = [];
  const digest = researchDigest(s.research, { perSource: 1500, total: 8000 });
  for (const [i, sec] of sections.entries()) {
    await ctx.progress(5 + (i / sections.length) * 90, `${op === "rewrite" ? "Viết lại" : "Cải thiện"} phần ${i + 1}/${sections.length}`);
    const body = sec.headingIndex === -1 ? sec.nodes : sec.nodes.slice(1);
    const md = docToMarkdown({ type: "doc", content: body });
    if (sec.headingIndex !== -1) out.push(sec.nodes[0]);
    if (!md.trim()) continue;
    const res = await generateObject("draft", sectionSchema, {
      ctx,
      schemaName: "article_section",
      system: `${EDITORIAL_GUIDELINES}\n\n${UNTRUSTED_NOTICE}\n\n${BLOCK_FORMAT_NOTE}`,
      prompt: [
        briefContext(s.brief, { categoryName: cat }),
        `Nghiên cứu (nếu có):\n${digest.text}`,
        `Liên kết được phép: các URL đang có trong đoạn gốc${digest.links.size ? `, ${[...digest.links.entries()].map(([id, u]) => `${id}=${u}`).join(", ")}` : ""}`,
        `${sec.heading ? `Phần "${sec.heading}"` : "Phần mở đầu"} hiện tại:\n${wrapArticle(md)}`,
        op === "rewrite"
          ? "Viết lại phần này bằng câu chữ mới, GIỮ NGUYÊN ý nghĩa, dữ kiện, số liệu, liên kết và thứ tự lập luận. Không thêm dữ kiện mới. lead = []."
          : "Cải thiện diễn đạt: sửa chính tả, ngữ pháp, câu rườm rà, câu sáo rỗng, chuyển ý chưa mượt. Giữ nguyên ý, dữ kiện, liên kết và giọng văn của tác giả; thay đổi tối thiểu cần thiết. lead = [].",
      ].join("\n\n"),
    });
    const allowed = new Map(digest.links);
    for (const m of md.matchAll(/\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g)) allowed.set(`L${allowed.size}`, m[1]);
    out.push(...toNodes(res.blocks, allowed, lang));
    for (const c of res.claimsToVerify) claims.push({ section: sec.heading || "Mở đầu", ...c });
  }
  await ctx.progress(100, "Đã xong");
  return { op, doc: { type: "doc", content: out }, claimsToVerify: claims };
}

/** Viết lại / mở rộng / tạo lại MỘT phần, không đụng các phần khác. */
export async function runSection(ctx: JobContext): Promise<SectionResult> {
  const sessionId = String(ctx.input.sessionId ?? "");
  const op = ctx.input.op as SectionResult["op"];
  const heading = String(ctx.input.heading ?? "");
  const markdown = String(ctx.input.markdown ?? "").slice(0, 30_000);
  const instruction = String(ctx.input.instruction ?? "").slice(0, 1000);
  const s = await loadSession(sessionId);
  const digest = researchDigest(s.research, { perSource: 2000, total: 10_000 });
  await ctx.progress(20, "Đang xử lý phần đã chọn");
  const whole = docToMarkdown(s.content);
  const allowed = new Map(digest.links);
  for (const m of markdown.matchAll(/\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g)) allowed.set(`L${allowed.size}`, m[1]);

  const task = {
    regenerate: "Viết lại toàn bộ phần này từ đầu theo tiêu đề, làm tốt hơn bản hiện tại (rõ hơn, cụ thể hơn), không lặp ý các phần khác.",
    expand: "Mở rộng phần này: thêm giải thích, ví dụ cụ thể, tiêu chí hoặc bước làm còn thiếu. Giữ nguyên nội dung đúng hiện có, không bịa số liệu. Độ dài khoảng 1,5–2 lần.",
    rewrite: "Viết lại phần này bằng câu chữ mới, giữ nguyên ý nghĩa, dữ kiện, liên kết.",
    improve: "Cải thiện diễn đạt, ngữ pháp, độ mạch lạc với thay đổi tối thiểu; giữ giọng văn tác giả.",
  }[op];
  if (!task) throw new AiError("INPUT_INVALID", { message: "Thao tác không hợp lệ." });

  const res = await generateObject("draft", sectionSchema, {
    ctx,
    schemaName: "article_section",
    system: `${EDITORIAL_GUIDELINES}\n\n${UNTRUSTED_NOTICE}\n\n${BLOCK_FORMAT_NOTE}`,
    prompt: [
      briefContext(s.brief),
      `Nghiên cứu:\n${digest.text}`,
      `Liên kết được phép: ${[...allowed.entries()].map(([id, u]) => `${id}=${u}`).join(", ") || "không có"}`,
      `Toàn bài (để giữ mạch, không lặp ý):\n${wrapArticle(whole.length > 12_000 ? `${whole.slice(0, 12_000)}…` : whole)}`,
      `Phần cần xử lý: ${heading ? `"${heading}"` : "đoạn mở đầu"}\n${wrapArticle(markdown || "(trống)")}`,
      `${task}${instruction ? `\nYêu cầu thêm của biên tập viên: ${instruction}` : ""}\nblocks KHÔNG gồm tiêu đề H2 của phần. lead = [].`,
    ].join("\n\n"),
  });
  await ctx.progress(100, "Đã có đề xuất");
  return { op, heading, baseHash: contentHash(markdown), nodes: toNodes(res.blocks, allowed, s.brief.language), claimsToVerify: res.claimsToVerify };
}
