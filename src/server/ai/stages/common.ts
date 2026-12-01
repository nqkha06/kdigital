import "server-only";

import { z } from "zod";

import type { ResearchData } from "@/lib/editorial/types";
import { db } from "@/server/db";
import { wrapSource } from "../guidelines";

/** Block nội dung do AI trả về (xem lib/editorial/doc.ts blocksToNodes). */
export const aiBlockSchema = z.object({
  type: z.enum(["paragraph", "heading3", "bullets", "numbered", "quote"]),
  text: z.string().max(5000),
  items: z.array(z.string().max(1200)).max(15),
});

export const claimSchema = z.object({ excerpt: z.string().max(500), reason: z.string().max(300) });

export const BLOCK_FORMAT_NOTE = `Định dạng block:
- paragraph: một đoạn văn trong "text", items = [].
- heading3: tiêu đề phụ H3 trong "text" (không định dạng), items = [].
- bullets / numbered: danh sách trong "items", text = "".
- quote: trích dẫn nguyên văn có nguồn trong "text".
Định dạng trong câu chỉ dùng **đậm**, *nghiêng* và [chữ](url). URL chỉ được lấy từ danh sách "Liên kết được phép"; không có thì không chèn link.
Gắn mã nguồn dạng [S1] ngay sau câu dùng dữ kiện từ nguồn đó (hệ thống sẽ chuyển thành liên kết).`;

export function categoryName(id: string) {
  if (!id) return Promise.resolve(undefined);
  return db.blogCategory.findUnique({ where: { id }, select: { name: true } }).then((r) => r?.name);
}

/** Tóm tắt nghiên cứu để đưa vào prompt các bước sau. */
export function researchDigest(research: (ResearchData & { texts?: Record<string, string> }) | null, opts: { sourceIds?: string[]; perSource?: number; total?: number } = {}) {
  if (!research) return { text: "Chưa có bước nghiên cứu — chỉ dùng kiến thức phổ thông, không đưa số liệu cụ thể.", links: new Map<string, string>() };
  const usable = research.sources.filter((s) => !s.error && !s.suspicious);
  const links = new Map<string, string>(usable.filter((s) => s.url).map((s) => [s.id, s.url]));
  const findings = research.findings.map((f) => `- ${f.claim}${f.sourceIds.length ? ` [${f.sourceIds.join(", ")}]` : " (chưa có nguồn — không dùng như dữ kiện chắc chắn)"}`).join("\n");
  const wanted = opts.sourceIds?.length ? usable.filter((s) => opts.sourceIds!.includes(s.id)) : usable;
  let budget = opts.total ?? 16_000;
  const blocks: string[] = [];
  for (const s of wanted) {
    const body = (research.texts?.[s.id] ?? s.excerpt).slice(0, Math.min(opts.perSource ?? 3000, budget));
    if (!body) continue;
    budget -= body.length;
    blocks.push(wrapSource(s.id, `title="${s.title.replace(/"/g, "'")}"${s.url ? ` url="${s.url}"` : ""}`, body));
    if (budget <= 0) break;
  }
  const text = [
    research.intent && `Mục tiêu tìm kiếm: ${research.intent}`,
    research.angle && `Góc tiếp cận: ${research.angle}`,
    research.audienceNeeds.length > 0 && `Nhu cầu độc giả:\n${research.audienceNeeds.map((x) => `- ${x}`).join("\n")}`,
    findings && `Phát hiện:\n${findings}`,
    research.limitations.length > 0 && `Giới hạn nghiên cứu: ${research.limitations.join(" ")}`,
    blocks.length > 0 && `Trích nguồn:\n${blocks.join("\n\n")}`,
  ]
    .filter(Boolean)
    .join("\n\n");
  return { text, links };
}

/**
 * Đổi [S1] trong văn bản AI thành link tới URL nguồn (chỉ với nguồn có URL);
 * mã không có thật bị xoá để không lộ ký hiệu lạ ra bài.
 */
export function resolveSourceMarkers(text: string, links: Map<string, string>, label = "nguồn") {
  return text.replace(/\s*\[((?:S\d+)(?:\s*,\s*S\d+)*)\]/g, (_m, group: string) => {
    const ids = group.split(",").map((x) => x.trim());
    const url = ids.map((id) => links.get(id)).find(Boolean);
    return url ? ` ([${label}](${url}))` : "";
  });
}
