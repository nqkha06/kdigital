import "server-only";

import { z } from "zod";

import { parseOutlineText, type Outline } from "@/lib/editorial/doc";
import type { OutlineResult } from "@/lib/editorial/types";
import { briefContext, EDITORIAL_GUIDELINES, UNTRUSTED_NOTICE } from "../guidelines";
import type { JobContext } from "../jobs/context";
import { generateObject } from "../llm";
import { loadSession } from "../session-store";
import { categoryName, researchDigest } from "./common";

/** Stage 2 — Dàn ý. Kết quả là đề xuất (job.result); người dùng sửa và duyệt trong Studio. */
const outlineSchema = z.object({
  title: z.string().max(200),
  titleAlternatives: z.array(z.string().max(200)).max(4),
  angle: z.string().max(500),
  sections: z
    .array(
      z.object({
        heading: z.string().max(120),
        points: z.array(z.string().max(300)).max(8),
        subheadings: z.array(z.string().max(120)).max(5),
        sourceIds: z.array(z.string().max(8)).max(6),
      }),
    )
    .min(2)
    .max(12),
});

export async function runOutline(ctx: JobContext): Promise<OutlineResult & { titleAlternatives: string[] }> {
  const sessionId = String(ctx.input.sessionId ?? "");
  const s = await loadSession(sessionId);
  await ctx.progress(10, "Đọc chủ đề và nghiên cứu");
  const digest = researchDigest(s.research, { perSource: 1500, total: 10_000 });
  const provided = s.brief.outlineText.trim() ? parseOutlineText(s.brief.outlineText) : null;

  await ctx.progress(30, provided ? "Hoàn thiện dàn ý bạn cung cấp" : "Lập dàn ý");
  const res = await generateObject("outline", outlineSchema, {
    ctx,
    schemaName: "article_outline",
    system: `${EDITORIAL_GUIDELINES}\n\n${UNTRUSTED_NOTICE}`,
    prompt: [
      `Lập dàn ý cho bài blog.\n${briefContext(s.brief, { categoryName: await categoryName(s.brief.categoryId) })}`,
      `Nghiên cứu:\n${digest.text}`,
      provided
        ? `Người dùng đã có dàn ý dưới đây. GIỮ NGUYÊN cấu trúc và thứ tự các phần; chỉ làm rõ ý chính (points), gợi ý H3 khi cần và gắn mã nguồn phù hợp:\n${provided.sections.map((x) => `## ${x.heading}\n${x.points.map((p) => `- ${p}`).join("\n")}`).join("\n")}`
        : "",
      `Yêu cầu dàn ý:
- title: tiêu đề bài rõ lợi ích, tự nhiên, dưới 70 ký tự, chứa từ khoá chính nếu có. titleAlternatives: 2–3 phương án khác.
- sections: các phần H2 theo trình tự logic người đọc cần. Không tạo phần "Mở bài"/"Giới thiệu" (đoạn mở đầu viết riêng). Phần cuối là bước tiếp theo/cân nhắc thực tế, không phải "Kết luận" tóm tắt.
- Số phần phù hợp độ dài mục tiêu (bài ngắn 3–4 phần, vừa 5–6, dài 7–9).
- points: điều cụ thể phần đó phải trả lời (không viết chung chung kiểu "giới thiệu về…").
- subheadings: chỉ khi phần đó thật sự cần chia nhỏ.
- sourceIds: mã nguồn nên dùng cho phần đó (chỉ mã có thật).`,
    ]
      .filter(Boolean)
      .join("\n\n"),
  });

  const validIds = new Set((s.research?.sources ?? []).filter((x) => !x.error).map((x) => x.id));
  const outline: Outline = {
    title: res.title.trim(),
    angle: res.angle.trim(),
    sections: res.sections.map((sec, i) => ({
      id: `s${i + 1}`,
      heading: sec.heading.trim(),
      points: sec.points.map((p) => p.trim()).filter(Boolean),
      subheadings: sec.subheadings.map((h) => h.trim()).filter(Boolean),
      sourceIds: sec.sourceIds.map((x) => x.trim().toUpperCase()).filter((x) => validIds.has(x)),
    })),
  };
  await ctx.progress(100, "Đã có dàn ý");
  return { outline, titleAlternatives: res.titleAlternatives };
}
