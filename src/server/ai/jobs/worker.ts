import "server-only";

import { randomBytes } from "node:crypto";
import os from "node:os";

import type { AiJob, Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { aiConfig } from "../config";
import { AiError, toAiError } from "../errors";
import type { JobContext, JobHandler } from "./context";
import { wakeListeners } from "./queue";

/**
 * Worker xử lý AiJob, chạy trong process Next.js (khởi động từ src/instrumentation.ts).
 * - Lấy job bằng UPDATE … FOR UPDATE SKIP LOCKED: an toàn khi chạy nhiều instance.
 * - Heartbeat mỗi 3 giây: gia hạn khoá và phát hiện yêu cầu huỷ.
 * - Job "mồ côi" (instance chết giữa chừng) được trả lại hàng đợi sau STALE_MS.
 * - Lỗi tạm thời → thử lại với backoff (10s, 40s…), tối đa maxAttempts lần.
 */
const HEARTBEAT_MS = 3_000;
const STALE_MS = 90_000;
const SWEEP_MS = 30_000;

type HandlerMap = Partial<Record<AiJob["kind"], JobHandler>>;

interface WorkerState {
  id: string;
  running: number;
  stopped: boolean;
  timer: NodeJS.Timeout | null;
  sweeper: NodeJS.Timeout | null;
  handlers: HandlerMap;
  ticking: boolean;
  wake: () => void;
}

const g = globalThis as unknown as { __kdAiWorker?: WorkerState };

export function backoffMs(attempt: number) {
  return Math.min(5 * 60_000, 10_000 * 4 ** Math.max(0, attempt - 1));
}

/** Đưa job RUNNING có khoá quá hạn về hàng đợi (hoặc FAILED nếu đã hết lượt). */
export async function recoverStaleJobs(now = new Date()) {
  const cutoff = new Date(now.getTime() - STALE_MS);
  const stale = await db.aiJob.findMany({ where: { status: "RUNNING", lockedAt: { lt: cutoff } }, select: { id: true, attempts: true, maxAttempts: true, lockedBy: true } });
  for (const j of stale) {
    if (j.attempts < j.maxAttempts) {
      await db.aiJob.updateMany({
        where: { id: j.id, status: "RUNNING", lockedBy: j.lockedBy },
        data: { status: "QUEUED", lockedAt: null, lockedBy: null, runAfter: now, stage: "Tiếp tục sau khi máy chủ khởi động lại" },
      });
    } else {
      await db.aiJob.updateMany({
        where: { id: j.id, status: "RUNNING", lockedBy: j.lockedBy },
        data: { status: "FAILED", finishedAt: now, lockedAt: null, errorCode: "TIMEOUT", errorMessage: "Tác vụ bị gián đoạn nhiều lần." },
      });
    }
    logger.warn("ai.job.stale_recovered", { jobId: j.id, attempts: j.attempts });
  }
  return stale.length;
}

/** Lấy một job QUEUED đến hạn (nguyên tử). */
export async function claimJob(workerId: string): Promise<AiJob | null> {
  const rows = await db.$queryRaw<{ id: string }[]>`
    UPDATE "AiJob" SET "status" = 'RUNNING', "lockedAt" = now(), "lockedBy" = ${workerId},
      "attempts" = "attempts" + 1, "startedAt" = COALESCE("startedAt", now()), "updatedAt" = now(),
      "stage" = 'Đang bắt đầu'
    WHERE "id" = (
      SELECT "id" FROM "AiJob"
      WHERE "status" = 'QUEUED' AND "runAfter" <= now() AND "cancelRequestedAt" IS NULL
      ORDER BY "createdAt" ASC
      FOR UPDATE SKIP LOCKED
      LIMIT 1
    )
    RETURNING "id"`;
  if (!rows.length) return null;
  return db.aiJob.findUnique({ where: { id: rows[0].id } });
}

/** Chạy một job đã claim. Xuất ra để test gọi trực tiếp. */
export async function executeJob(job: AiJob, workerId: string, handlers: HandlerMap): Promise<AiJob["status"]> {
  const controller = new AbortController();
  const started = Date.now();
  let lastProgressWrite = 0;
  let lostLock = false;

  const beat = async () => {
    try {
      const res = await db.aiJob.updateMany({ where: { id: job.id, lockedBy: workerId, status: "RUNNING" }, data: { lockedAt: new Date() } });
      if (res.count === 0) {
        lostLock = true;
        controller.abort(new AiError("CANCELLED", { message: "Tác vụ đã được chuyển cho tiến trình khác." }));
        return;
      }
      const row = await db.aiJob.findUnique({ where: { id: job.id }, select: { cancelRequestedAt: true } });
      if (row?.cancelRequestedAt) controller.abort(new AiError("CANCELLED"));
    } catch (error) {
      logger.warn("ai.job.heartbeat_failed", { jobId: job.id, error: error as Error });
    }
  };
  const hb = setInterval(beat, HEARTBEAT_MS);

  const ctx: JobContext = {
    job,
    jobId: job.id,
    userId: job.userId,
    signal: controller.signal,
    input: (job.input ?? {}) as Record<string, unknown>,
    async progress(pct, stage) {
      ctx.throwIfCancelled();
      const now = Date.now();
      if (now - lastProgressWrite < 700 && pct < 100) return;
      lastProgressWrite = now;
      await db.aiJob.updateMany({ where: { id: job.id, lockedBy: workerId }, data: { progress: Math.max(0, Math.min(99, Math.round(pct))), stage: stage.slice(0, 160) } });
    },
    async checkpoint(partial) {
      await db.aiJob.updateMany({ where: { id: job.id, lockedBy: workerId }, data: { result: partial as Prisma.InputJsonValue } });
    },
    throwIfCancelled() {
      if (controller.signal.aborted) throw toAiError(controller.signal.reason, controller.signal);
    },
  };

  logger.info("ai.job.started", { jobId: job.id, kind: job.kind, attempt: job.attempts });
  try {
    const handler = handlers[job.kind];
    if (!handler) throw new AiError("INTERNAL", { detail: `Không có handler cho ${job.kind}` });
    await beat();
    ctx.throwIfCancelled();
    const result = await handler(ctx);
    ctx.throwIfCancelled();
    const done = await db.aiJob.updateMany({
      where: { id: job.id, lockedBy: workerId, status: "RUNNING" },
      data: { status: "SUCCEEDED", progress: 100, stage: "Hoàn tất", result: (result ?? {}) as Prisma.InputJsonValue, finishedAt: new Date(), lockedAt: null, lockedBy: null, errorCode: null, errorMessage: null },
    });
    logger.info("ai.job.succeeded", { jobId: job.id, kind: job.kind, ms: Date.now() - started, applied: done.count > 0 });
    return "SUCCEEDED";
  } catch (e) {
    const err = toAiError(e, controller.signal);
    if (lostLock) return "RUNNING";
    if (err.code === "CANCELLED") {
      await db.aiJob.updateMany({
        where: { id: job.id, lockedBy: workerId },
        data: { status: "CANCELLED", finishedAt: new Date(), lockedAt: null, lockedBy: null, stage: "Đã huỷ", errorCode: "CANCELLED", errorMessage: err.message },
      });
      logger.info("ai.job.cancelled", { jobId: job.id, kind: job.kind });
      return "CANCELLED";
    }
    const fresh = await db.aiJob.findUnique({ where: { id: job.id }, select: { attempts: true, maxAttempts: true, cancelRequestedAt: true } });
    const canRetry = err.retryable && fresh && fresh.attempts < fresh.maxAttempts && !fresh.cancelRequestedAt;
    if (canRetry) {
      const wait = Math.max(err.retryAfterMs ?? 0, backoffMs(fresh.attempts));
      await db.aiJob.updateMany({
        where: { id: job.id, lockedBy: workerId },
        data: { status: "QUEUED", lockedAt: null, lockedBy: null, runAfter: new Date(Date.now() + wait), stage: `Thử lại sau ${Math.round(wait / 1000)} giây (${err.message})`, errorCode: err.code, errorMessage: err.message.slice(0, 500) },
      });
      logger.warn("ai.job.retry_scheduled", { jobId: job.id, kind: job.kind, code: err.code, detail: err.detail, waitMs: wait, attempt: fresh.attempts });
      return "QUEUED";
    }
    await db.aiJob.updateMany({
      where: { id: job.id, lockedBy: workerId },
      data: { status: "FAILED", finishedAt: new Date(), lockedAt: null, lockedBy: null, stage: "Lỗi", errorCode: err.code, errorMessage: err.message.slice(0, 500) },
    });
    logger.error("ai.job.failed", { jobId: job.id, kind: job.kind, code: err.code, detail: err.detail, ms: Date.now() - started });
    return "FAILED";
  } finally {
    clearInterval(hb);
  }
}

async function tick(state: WorkerState) {
  if (state.ticking || state.stopped) return;
  state.ticking = true;
  try {
    while (!state.stopped && state.running < aiConfig.worker.concurrency) {
      const job = await claimJob(state.id);
      if (!job) break;
      state.running++;
      void executeJob(job, state.id, state.handlers)
        .catch((error) => logger.error("ai.job.execute_crashed", { jobId: job.id, error: error as Error }))
        .finally(() => {
          state.running--;
          void tick(state);
        });
    }
  } catch (error) {
    logger.error("ai.worker.tick_failed", { error: error as Error });
  } finally {
    state.ticking = false;
  }
}

export function startWorker(handlers: HandlerMap) {
  if (g.__kdAiWorker && !g.__kdAiWorker.stopped) {
    g.__kdAiWorker.handlers = handlers;
    return g.__kdAiWorker;
  }
  const state: WorkerState = {
    id: `${os.hostname().slice(0, 40)}:${process.pid}:${randomBytes(4).toString("hex")}`,
    running: 0,
    stopped: false,
    timer: null,
    sweeper: null,
    handlers,
    ticking: false,
    wake: () => void tick(state),
  };
  g.__kdAiWorker = state;
  wakeListeners.add(state.wake);
  state.timer = setInterval(() => void tick(state), aiConfig.worker.pollMs);
  state.sweeper = setInterval(() => void recoverStaleJobs().catch((error) => logger.error("ai.worker.sweep_failed", { error })), SWEEP_MS);
  state.timer.unref?.();
  state.sweeper.unref?.();
  void recoverStaleJobs()
    .catch((error) => logger.error("ai.worker.sweep_failed", { error }))
    .finally(() => void tick(state));
  logger.info("ai.worker.started", { workerId: state.id, concurrency: aiConfig.worker.concurrency });
  return state;
}

export function stopWorker() {
  const s = g.__kdAiWorker;
  if (!s) return;
  s.stopped = true;
  if (s.timer) clearInterval(s.timer);
  if (s.sweeper) clearInterval(s.sweeper);
  wakeListeners.delete(s.wake);
  g.__kdAiWorker = undefined;
}

export function workerStatus() {
  const s = g.__kdAiWorker;
  return s ? { id: s.id, running: s.running, stopped: s.stopped } : null;
}
