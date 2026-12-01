import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { aiConfig } from "./config";
import { AiError } from "./errors";
import { costOf, type UsageNumbers } from "./pricing";

/** Ngữ cảnh của một lần chạy: job nào, ai yêu cầu, tín hiệu huỷ. */
export interface RunContext {
  jobId: string | null;
  userId: string | null;
  signal: AbortSignal;
}

/**
 * Ghi một lần gọi nhà cung cấp vào AiUsage và cộng dồn chi phí vào AiJob.
 * Ghi ngay sau mỗi lần gọi (kể cả khi job sau đó thất bại) để số liệu chi phí khớp hoá đơn thật;
 * retry tạo lần gọi mới nên không bao giờ bị cộng trùng.
 */
export async function recordUsage(entry: {
  ctx: RunContext;
  task: string;
  provider: string;
  model: string;
  usage: UsageNumbers;
  ok: boolean;
  durationMs: number;
}): Promise<number | null> {
  const cost = costOf(entry.provider, entry.model, entry.usage, { imageFallbackUsd: aiConfig.image.fallbackCostUsd });
  try {
    await db.aiUsage.create({
      data: {
        jobId: entry.ctx.jobId,
        userId: entry.ctx.userId,
        task: entry.task,
        provider: entry.provider,
        model: entry.model.slice(0, 80),
        inputTokens: entry.usage.inputTokens,
        cachedInputTokens: entry.usage.cachedInputTokens,
        outputTokens: entry.usage.outputTokens,
        webSearches: entry.usage.webSearches,
        images: entry.usage.images,
        costUsd: cost === null ? null : new Prisma.Decimal(cost),
        ok: entry.ok,
        durationMs: Math.round(entry.durationMs),
      },
    });
    if (entry.ctx.jobId) {
      await db.aiJob.update({
        where: { id: entry.ctx.jobId },
        data: { provider: entry.provider, model: entry.model.slice(0, 80), ...(cost !== null ? { costUsd: { increment: new Prisma.Decimal(cost) } } : {}) },
      });
    }
  } catch (error) {
    // Không để lỗi ghi số liệu làm hỏng tác vụ, nhưng phải để lại dấu vết.
    logger.error("ai.usage.record_failed", { jobId: entry.ctx.jobId, error: error as Error });
  }
  logger.info("ai.call", {
    jobId: entry.ctx.jobId,
    task: entry.task,
    provider: entry.provider,
    model: entry.model,
    ok: entry.ok,
    ms: Math.round(entry.durationMs),
    in: entry.usage.inputTokens,
    cached: entry.usage.cachedInputTokens,
    out: entry.usage.outputTokens,
    searches: entry.usage.webSearches,
    images: entry.usage.images,
    costUsd: cost,
  });
  return cost;
}

/** Đầu tháng theo giờ Việt Nam (UTC+7). */
export function monthStart(now = new Date()) {
  const vn = new Date(now.getTime() + 7 * 3600_000);
  return new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), 1) - 7 * 3600_000);
}

export async function monthlySpend(userId?: string | null) {
  const where = { createdAt: { gte: monthStart() }, ...(userId ? { userId } : {}) };
  const agg = await db.aiUsage.aggregate({ where, _sum: { costUsd: true, images: true } });
  return { costUsd: Number(agg._sum.costUsd ?? 0), images: agg._sum.images ?? 0 };
}

/** Chặn trước khi gọi nhà cung cấp nếu chi phí ước tính vượt ngân sách tháng. */
export async function assertBudget(userId: string | null, estimateUsd: number) {
  const limits = aiConfig.limits;
  const [all, mine] = await Promise.all([monthlySpend(null), userId ? monthlySpend(userId) : Promise.resolve(null)]);
  if (all.costUsd + estimateUsd > limits.monthlyBudgetUsd) {
    throw new AiError("BUDGET_EXCEEDED", {
      message: `Đã dùng ${fmt(all.costUsd)} / ${fmt(limits.monthlyBudgetUsd)} ngân sách AI của tháng (tác vụ này ước tính tối đa ${fmt(estimateUsd)}). Quản trị viên có thể tăng AI_MONTHLY_BUDGET_USD.`,
    });
  }
  if (mine && mine.costUsd + estimateUsd > limits.userMonthlyBudgetUsd) {
    throw new AiError("BUDGET_EXCEEDED", {
      message: `Bạn đã dùng ${fmt(mine.costUsd)} / ${fmt(limits.userMonthlyBudgetUsd)} ngân sách AI cá nhân của tháng.`,
    });
  }
}

export async function assertImageQuota(count = 1) {
  const { images } = await monthlySpend(null);
  const limit = aiConfig.limits.monthlyImageLimit;
  if (images + count > limit) {
    throw new AiError("BUDGET_EXCEEDED", { message: `Đã tạo ${images} / ${limit} ảnh AI trong tháng. Tải ảnh lên thủ công hoặc nhờ quản trị viên tăng AI_MONTHLY_IMAGE_LIMIT.` });
  }
}

const fmt = (n: number) => `$${n.toFixed(2)}`;
