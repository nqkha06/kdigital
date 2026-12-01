import "server-only";

import { z } from "zod";

import { docToMarkdown, textOf } from "@/lib/editorial/doc";
import { lintDoc, type EditorialIssue } from "@/lib/editorial/lint";
import type { ReviewData } from "@/lib/editorial/types";
import { AiError } from "../errors";
import { briefContext, EDITORIAL_GUIDELINES, UNTRUSTED_NOTICE, wrapArticle } from "../guidelines";
import type { JobContext } from "../jobs/context";
import { generateObject } from "../llm";
import { loadSession, updateWorkerColumns } from "../session-store";
import { researchDigest } from "./common";

/**
 * Stage 4 — Biên tập. Kết hợp kiểm tra cứng (lint) và nhận xét của AI.
 * Chỉ trả về gợi ý; mỗi gợi ý có trích đoạn nguyên văn — gợi ý nào trích sai (không có trong bài)
 * bị loại, để không đề xuất sửa những chỗ không tồn tại hoặc người dùng đã sửa.
 */
const reviewSchema = z.object({
  summary: z.string().max(1200),
  issues: z
    .array(
      z.object({
        kind: z.enum(["coherence", "repetition", "cliche", "unverified", "spelling", "structure", "tone", "keyword_stuffing", "other"]),
        severity: z.enum(["info", "warn", "error"]),
        message: z.string().max(400),
        excerpt: z.string().max(500),
        replacement: z.string().max(1500),
      }),
    )
    .max(30),
});

const squash = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

export async function runReview(ctx: JobContext) {
  const sessionId = String(ctx.input.sessionId ?? "");
  const s = await loadSession(sessionId);
  const version = s.row.version;
  const md = docToMarkdown(s.content);
  if (!textOf(s.content).trim()) throw new AiError("INPUT_INVALID", { message: "Bài chưa có nội dung để biên tập." });

  await ctx.progress(10, "Kiểm tra văn phong tự động");
  const lint = lintDoc(s.content, { primaryKeyword: s.brief.primaryKeyword, language: s.brief.language });

  await ctx.progress(30, "AI đọc và nhận xét bài");
  const digest = researchDigest(s.research, { perSource: 1200, total: 8000 });
  const res = await generateObject("review", reviewSchema, {
    ctx,
    schemaName: "editorial_review",
    system: `${EDITORIAL_GUIDELINES}\n\n${UNTRUSTED_NOTICE}\n\nBạn đang ở vai trò biên tập viên duyệt bài, không viết lại cả bài.`,
    prompt: [
      briefContext(s.brief),
      `Nghiên cứu/nguồn đã có (để đối chiếu dữ kiện):\n${digest.text}`,
      `Bài cần duyệt:\n${wrapArticle(md.length > 60_000 ? md.slice(0, 60_000) : md)}`,
      `Duyệt bài và liệt kê vấn đề quan trọng nhất (tối đa 25), ưu tiên:
1. Khẳng định/số liệu không có trong nguồn hoặc nghe như bịa (kind=unverified, severity=error nếu có số cụ thể).
2. Mạch lạc: chuyển ý đứt, phần lạc đề, thứ tự chưa hợp lý (coherence/structure).
3. Ý hoặc câu lặp lại giữa các phần (repetition).
4. Câu sáo rỗng, máy móc, giọng không hợp độc giả (cliche/tone).
5. Lỗi chính tả, ngữ pháp, dấu câu (spelling).
Mỗi vấn đề: excerpt là trích NGUYÊN VĂN một câu/cụm trong bài (copy chính xác); replacement là câu thay thế cụ thể (để trống nếu cần biên tập viên tự quyết, ví dụ cần kiểm chứng số liệu).
summary: 2–4 câu nhận xét tổng thể (điểm mạnh, điều cần sửa nhất). Không chấm điểm.`,
    ].join("\n\n"),
  });

  const docText = squash(textOf(s.content));
  let n = 0;
  const aiIssues: EditorialIssue[] = res.issues
    .filter((i) => !i.excerpt.trim() || docText.includes(squash(i.excerpt)))
    .map((i) => ({ id: `ai-${++n}`, kind: i.kind, severity: i.severity, message: i.message, excerpt: i.excerpt.trim(), replacement: i.replacement.trim(), source: "ai" as const }));

  const review: ReviewData = { version, summary: res.summary, issues: [...aiIssues, ...lint], createdAt: new Date().toISOString() };
  await updateWorkerColumns(sessionId, () => ({ review }));
  await ctx.progress(100, "Đã xong biên tập");
  return { version, issues: review.issues.length, dropped: res.issues.length - aiIssues.length };
}
