import "server-only";

import type { z } from "zod";

import { aiConfig, CALL_TIMEOUT_MS, imageModel, MAX_OUTPUT_TOKENS, textModelFor, type TextTask } from "./config";
import { AiError, toAiError } from "./errors";
import { estimateCallCost } from "./pricing";
import { imageProvider, textProvider } from "./providers";
import { emptyUsage, type ImageRequest, type ResearchResult } from "./providers/types";
import { extractJson, toProviderSchema, validateStructured } from "./schema";
import { assertBudget, assertImageQuota, recordUsage, type RunContext } from "./usage";

/** Ước lượng thô số token từ số ký tự (tiếng Việt ~2,5 ký tự/token) — chỉ dùng để kiểm tra ngân sách. */
export const approxTokens = (text: string) => Math.ceil(text.length / 2.5);

function requireModel(task: TextTask) {
  const ref = textModelFor(task);
  if (!ref) {
    throw new AiError("NOT_CONFIGURED", {
      message: "Chưa cấu hình AI cho tác vụ này. Thêm ANTHROPIC_API_KEY hoặc OPENAI_API_KEY (xem DEPLOY.md).",
    });
  }
  return ref;
}

const callSignal = (ctx: RunContext, ms: number) => AbortSignal.any([ctx.signal, AbortSignal.timeout(ms)]);

/**
 * Sinh dữ liệu có cấu trúc, kiểm tra bằng Zod.
 * - Kết quả sai cấu trúc → gửi lỗi lại cho model sửa đúng 1 lần, sau đó báo INVALID_OUTPUT (không retry vô hạn).
 * - Bị cắt do max_tokens → thử lại 1 lần với giới hạn gấp đôi.
 * - Mỗi lần gọi đều được ghi chi phí và kiểm tra ngân sách trước.
 */
export async function generateObject<T>(
  task: TextTask,
  schema: z.ZodType<T>,
  opts: { system: string; prompt: string; ctx: RunContext; schemaName: string; maxOutputTokens?: number },
): Promise<T> {
  const ref = requireModel(task);
  const provider = textProvider(ref.provider);
  const jsonSchema = toProviderSchema(schema);
  let maxTokens = opts.maxOutputTokens ?? MAX_OUTPUT_TOKENS[task];
  let repair: { previous: string; feedback: string } | undefined;
  let grew = false;

  for (let attempt = 0; attempt < 4; attempt++) {
    const inputTokens = approxTokens(opts.system + opts.prompt + (repair?.previous ?? ""));
    await assertBudget(opts.ctx.userId, estimateCallCost(ref.provider, ref.model, inputTokens, maxTokens));
    const signal = callSignal(opts.ctx, CALL_TIMEOUT_MS[task]);
    const started = performance.now();
    let res;
    try {
      res = await provider.structured({ model: ref.model, system: opts.system, prompt: opts.prompt, schema: jsonSchema, schemaName: opts.schemaName, maxOutputTokens: maxTokens, signal, repair });
    } catch (e) {
      await recordUsage({ ctx: opts.ctx, task, provider: ref.provider, model: ref.model, usage: emptyUsage(), ok: false, durationMs: performance.now() - started });
      throw toAiError(e, signal);
    }
    await recordUsage({ ctx: opts.ctx, task, provider: ref.provider, model: ref.model, usage: res.usage, ok: res.stop === "end", durationMs: performance.now() - started });

    if (res.stop === "refusal") throw new AiError("REFUSED");
    if (res.stop === "max_tokens") {
      if (!grew) {
        grew = true;
        maxTokens = Math.min(64_000, maxTokens * 2);
        continue;
      }
      throw new AiError("OUTPUT_TRUNCATED");
    }

    let data: unknown;
    let issues: string;
    try {
      data = extractJson(res.text);
      const v = validateStructured(schema, data);
      if (v.ok) return v.data;
      issues = v.issues;
    } catch {
      issues = "- Kết quả không phải JSON hợp lệ.";
    }
    if (repair) throw new AiError("INVALID_OUTPUT", { detail: issues });
    repair = {
      previous: res.text.slice(0, 40_000),
      feedback: `Kết quả chưa đúng cấu trúc yêu cầu:\n${issues}\nHãy trả lại TOÀN BỘ JSON đã sửa, giữ nguyên nội dung hợp lệ.`,
    };
  }
  throw new AiError("INVALID_OUTPUT");
}

/** Tìm kiếm web có trích dẫn (server tool của nhà cung cấp). */
export async function researchWeb(opts: { system: string; prompt: string; ctx: RunContext }): Promise<ResearchResult> {
  const ref = requireModel("research");
  const provider = textProvider(ref.provider);
  const maxTokens = MAX_OUTPUT_TOKENS.research;
  const maxSearches = aiConfig.webSearch.maxUses;
  await assertBudget(opts.ctx.userId, estimateCallCost(ref.provider, ref.model, approxTokens(opts.prompt) + maxSearches * 4000, maxTokens) + maxSearches * 0.01);
  const signal = callSignal(opts.ctx, CALL_TIMEOUT_MS.research);
  const started = performance.now();
  try {
    const res = await provider.research({ model: ref.model, system: opts.system, prompt: opts.prompt, maxSearches, maxOutputTokens: maxTokens, signal });
    await recordUsage({ ctx: opts.ctx, task: "research.web", provider: ref.provider, model: ref.model, usage: res.usage, ok: res.stop === "end", durationMs: performance.now() - started });
    if (res.stop === "refusal") throw new AiError("REFUSED");
    return res;
  } catch (e) {
    if (!(e instanceof AiError && e.code === "REFUSED")) {
      await recordUsage({ ctx: opts.ctx, task: "research.web", provider: ref.provider, model: ref.model, usage: emptyUsage(), ok: false, durationMs: performance.now() - started });
    }
    throw toAiError(e, signal);
  }
}

/** Tạo một ảnh. Trả về byte ảnh gốc (chưa tối ưu). */
export async function generateImage(opts: { prompt: string; size: ImageRequest["size"]; ctx: RunContext }): Promise<{ bytes: Buffer; model: string }> {
  const ref = imageModel();
  if (!ref) throw new AiError("NOT_CONFIGURED", { message: "Chưa cấu hình tạo ảnh AI (cần OPENAI_API_KEY)." });
  await assertImageQuota(1);
  await assertBudget(opts.ctx.userId, aiConfig.image.fallbackCostUsd ?? 0.05);
  const provider = imageProvider(ref.provider);
  const signal = callSignal(opts.ctx, CALL_TIMEOUT_MS.image);
  const started = performance.now();
  try {
    const res = await provider.generate({ model: ref.model, prompt: opts.prompt, size: opts.size, quality: aiConfig.image.quality, signal });
    await recordUsage({ ctx: opts.ctx, task: "image", provider: ref.provider, model: ref.model, usage: res.usage, ok: true, durationMs: performance.now() - started });
    return { bytes: res.bytes, model: ref.model };
  } catch (e) {
    await recordUsage({ ctx: opts.ctx, task: "image", provider: ref.provider, model: ref.model, usage: emptyUsage(), ok: false, durationMs: performance.now() - started });
    throw toAiError(e, signal);
  }
}
