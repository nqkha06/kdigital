import "server-only";

import { z } from "zod";

import { toneOptions } from "@/lib/editorial/brief";
import { ASSIST_OPS, type AssistOp, type AssistResult } from "@/lib/editorial/types";
import { AiError } from "../errors";
import { briefContext, EDITORIAL_GUIDELINES, UNTRUSTED_NOTICE, wrapArticle } from "../guidelines";
import type { JobContext } from "../jobs/context";
import { generateObject } from "../llm";
import { loadSession } from "../session-store";

/** Trợ lý trong trình soạn thảo: xử lý đoạn đang chọn, luôn trả về đề xuất (không ghi vào bài). */
const assistSchema = z.object({
  alternatives: z.array(z.string().max(6000)).min(1).max(3),
  note: z.string().max(400),
});

const INSTRUCTIONS: Record<AssistOp, string> = {
  rewrite: "Viết lại đoạn này rõ ràng, tự nhiên hơn. Giữ nguyên ý nghĩa, dữ kiện, số liệu và độ dài tương đương.",
  shorten: "Rút gọn còn khoảng 50–60% độ dài, giữ ý chính và dữ kiện quan trọng.",
  expand: "Mở rộng đoạn này với giải thích hoặc ví dụ cụ thể (khoảng 1,5–2 lần). Không bịa số liệu, tên riêng hay trải nghiệm.",
  simplify: "Viết lại cho người không chuyên dễ hiểu: câu ngắn, giải thích thuật ngữ, giữ đúng nội dung.",
  tone: "Chuyển sang giọng điệu được yêu cầu, giữ nguyên nội dung.",
  grammar: "CHỈ sửa lỗi chính tả, ngữ pháp, dấu câu. Không đổi cách diễn đạt hay từ ngữ khi không sai.",
  seo: "Lồng từ khoá chính/phụ một cách tự nhiên nếu hợp lý; không nhồi, không làm câu gượng. Nếu đoạn đã ổn, giữ gần như nguyên.",
  alternatives: "Đưa ra 3 phương án diễn đạt khác nhau (khác cấu trúc câu, không chỉ đổi từ), cùng ý nghĩa.",
};

export async function runAssist(ctx: JobContext): Promise<AssistResult> {
  const op = ctx.input.op as AssistOp;
  if (!(op in ASSIST_OPS)) throw new AiError("INPUT_INVALID", { message: "Thao tác không hợp lệ." });
  const text = String(ctx.input.text ?? "").slice(0, 6000);
  if (!text.trim()) throw new AiError("INPUT_INVALID", { message: "Chưa chọn đoạn văn." });
  const context = String(ctx.input.context ?? "").slice(0, 3000);
  const tone = String(ctx.input.tone ?? "");
  const s = await loadSession(String(ctx.input.sessionId ?? ""));
  await ctx.progress(30, `${ASSIST_OPS[op]}…`);

  const res = await generateObject("assist", assistSchema, {
    ctx,
    schemaName: "assist_alternatives",
    system: `${EDITORIAL_GUIDELINES}\n\n${UNTRUSTED_NOTICE}\nChỉ trả về văn bản thay thế cho đoạn được chọn, định dạng trong câu chỉ dùng **đậm** và *nghiêng*. Giữ nguyên các liên kết dạng [chữ](url) có sẵn.`,
    prompt: [
      briefContext(s.brief),
      context ? `Ngữ cảnh xung quanh:\n${wrapArticle(context)}` : "",
      `Đoạn được chọn:\n${wrapArticle(text)}`,
      `${INSTRUCTIONS[op]}${op === "tone" ? ` Giọng điệu: ${tone in toneOptions ? toneOptions[tone as keyof typeof toneOptions] : tone || toneOptions[s.brief.tone]}.` : ""}`,
      `alternatives: ${op === "alternatives" ? "đúng 3 phương án" : "1 phương án"}. note: lưu ý ngắn nếu có (vd "đoạn gốc có số liệu chưa rõ nguồn"), không thì để trống.`,
    ]
      .filter(Boolean)
      .join("\n\n"),
  });
  await ctx.progress(100, "Đã có đề xuất");
  return { op, original: text, alternatives: res.alternatives.map((a) => a.trim()).filter(Boolean), note: res.note };
}
