import "server-only";

import { createHash } from "node:crypto";

import type { AiJobKind, Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import type { JobView } from "@/lib/editorial/types";
import { aiConfig } from "../config";
import { AiError } from "../errors";
import { PROMPT_VERSION } from "../guidelines";
import { assertBudget } from "../usage";

/** Đánh thức worker trong cùng process ngay khi có job mới (không phải đợi chu kỳ poll). */
type Waker = () => void;
const g = globalThis as unknown as { __kdAiWake?: Set<Waker> };
g.__kdAiWake ??= new Set();
export const wakeListeners = g.__kdAiWake;
export function wakeWorker() {
  for (const w of wakeListeners) w();
}

/** Hash ổn định của kind + input (khoá sắp xếp) — chặn bấm hai lần tạo hai job giống nhau. */
export function inputHash(kind: string, input: unknown) {
  const stable = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(stable) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, stable((v as Record<string, unknown>)[k])])) : v;
  return createHash("sha256").update(`${kind}:${JSON.stringify(stable(input))}`).digest("hex");
}

const IDEMPOTENCY = /^[A-Za-z0-9_-]{8,80}$/;

export interface EnqueueArgs {
  kind: AiJobKind;
  sessionId: string | null;
  userId: string;
  input: Record<string, unknown>;
  idempotencyKey: string;
  maxAttempts?: number;
}

/**
 * Tạo job, đảm bảo:
 * - Cùng idempotencyKey → trả về job đã có (client gửi lại do mạng chập chờn không tạo job mới).
 * - Job giống hệt (cùng kind + input) đang QUEUED/RUNNING → trả về job đó.
 * - Giới hạn số job đang chạy và số job/giờ của mỗi người; chặn sớm khi đã hết ngân sách.
 */
export async function enqueueJob(args: EnqueueArgs): Promise<{ job: { id: string; status: string }; reused: boolean }> {
  if (!IDEMPOTENCY.test(args.idempotencyKey)) throw new AiError("INPUT_INVALID", { message: "Thiếu hoặc sai khoá idempotency." });

  const existing = await db.aiJob.findUnique({ where: { idempotencyKey: args.idempotencyKey }, select: { id: true, status: true, userId: true, kind: true } });
  if (existing) {
    if (existing.userId !== args.userId || existing.kind !== args.kind) throw new AiError("CONFLICT", { message: "Khoá idempotency đã được dùng cho thao tác khác." });
    return { job: existing, reused: true };
  }

  const input = { ...args.input, promptVersion: PROMPT_VERSION };
  const hash = inputHash(args.kind, { ...args.input, sessionId: args.sessionId });
  const limits = aiConfig.limits;
  const [active, lastHour] = await Promise.all([
    db.aiJob.count({ where: { userId: args.userId, status: { in: ["QUEUED", "RUNNING"] } } }),
    db.aiJob.count({ where: { userId: args.userId, createdAt: { gte: new Date(Date.now() - 3600_000) } } }),
  ]);
  if (active >= limits.maxActiveJobsPerUser) {
    throw new AiError("LIMIT_EXCEEDED", { message: `Bạn đang có ${active} tác vụ AI chạy. Chờ một tác vụ xong hoặc huỷ bớt.` });
  }
  if (lastHour >= limits.userJobsPerHour) {
    throw new AiError("LIMIT_EXCEEDED", { message: `Đã chạy ${lastHour} tác vụ AI trong 1 giờ qua (giới hạn ${limits.userJobsPerHour}). Vui lòng thử lại sau.` });
  }
  // Đã vượt ngân sách thì báo ngay, không đợi worker.
  await assertBudget(args.userId, 0);

  try {
    const outcome = await db.$transaction(async (tx) => {
      // Khoá theo hash để hai request đồng thời (khác khoá idempotency) không tạo hai job giống nhau.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${hash}))`;
      const duplicate = await tx.aiJob.findFirst({ where: { inputHash: hash, status: { in: ["QUEUED", "RUNNING"] } }, select: { id: true, status: true } });
      if (duplicate) return { job: duplicate, reused: true };
      const job = await tx.aiJob.create({
      data: {
        kind: args.kind,
        sessionId: args.sessionId,
        userId: args.userId,
        idempotencyKey: args.idempotencyKey,
        inputHash: hash,
        input: input as Prisma.InputJsonValue,
        maxAttempts: args.maxAttempts ?? 3,
        stage: "Đang chờ xử lý",
      },
      select: { id: true, status: true },
      });
      return { job, reused: false };
    });
    if (!outcome.reused) wakeWorker();
    return outcome;
  } catch (e) {
    // Hai request cùng khoá tới cùng lúc: request thua đọc lại job của request thắng.
    if (typeof e === "object" && e && "code" in e && (e as { code: string }).code === "P2002") {
      const again = await db.aiJob.findUnique({ where: { idempotencyKey: args.idempotencyKey }, select: { id: true, status: true } });
      if (again) return { job: again, reused: true };
    }
    throw e;
  }
}

/**
 * Huỷ job: QUEUED → CANCELLED ngay; RUNNING → đặt cờ, worker phát hiện qua heartbeat và ngắt
 * lệnh gọi nhà cung cấp đang chạy (AbortSignal).
 */
export async function cancelJob(jobId: string, actor: { id: string; isAdmin: boolean }) {
  const job = await db.aiJob.findUnique({ where: { id: jobId }, select: { id: true, userId: true, status: true } });
  if (!job) throw new AiError("INPUT_INVALID", { message: "Không tìm thấy tác vụ." });
  if (job.userId !== actor.id && !actor.isAdmin) throw new AiError("INPUT_INVALID", { message: "Bạn chỉ huỷ được tác vụ của mình." });
  const queued = await db.aiJob.updateMany({
    where: { id: jobId, status: "QUEUED" },
    data: { status: "CANCELLED", cancelRequestedAt: new Date(), finishedAt: new Date(), stage: "Đã huỷ", errorCode: "CANCELLED", errorMessage: "Tác vụ đã bị huỷ." },
  });
  if (queued.count) return "CANCELLED" as const;
  const running = await db.aiJob.updateMany({ where: { id: jobId, status: "RUNNING" }, data: { cancelRequestedAt: new Date(), stage: "Đang huỷ…" } });
  return running.count ? ("CANCELLING" as const) : ("NOOP" as const);
}

/** Chạy lại job FAILED/CANCELLED: tạo job mới cùng input (giữ lịch sử job cũ). */
export async function retryJob(jobId: string, userId: string, idempotencyKey: string) {
  const job = await db.aiJob.findUnique({ where: { id: jobId } });
  if (!job || (job.status !== "FAILED" && job.status !== "CANCELLED")) throw new AiError("INPUT_INVALID", { message: "Chỉ chạy lại được tác vụ đã lỗi hoặc đã huỷ." });
  const input = { ...(job.input as Record<string, unknown>) };
  delete input.promptVersion;
  // Bản nháp viết dở: tiếp tục từ các phần đã xong thay vì trả tiền viết lại.
  if (job.kind === "DRAFT" && job.result && typeof job.result === "object" && "sections" in (job.result as object)) {
    input.resumeFromJobId = job.id;
  }
  return enqueueJob({ kind: job.kind, sessionId: job.sessionId, userId, input, idempotencyKey });
}

export function toJobView(job: {
  id: string;
  kind: string;
  status: JobView["status"];
  progress: number;
  stage: string | null;
  attempts: number;
  maxAttempts: number;
  errorCode: string | null;
  errorMessage: string | null;
  result: unknown;
  costUsd: Prisma.Decimal | null;
  createdAt: Date;
  finishedAt: Date | null;
}): JobView {
  return {
    id: job.id,
    kind: job.kind,
    status: job.status,
    progress: job.progress,
    stage: job.stage,
    attempts: job.attempts,
    maxAttempts: job.maxAttempts,
    errorCode: job.errorCode,
    errorMessage: job.errorMessage,
    // Kết quả trung gian (bản nháp viết dở) chỉ trả khi xong để giảm dung lượng poll.
    result: job.status === "SUCCEEDED" ? job.result : null,
    costUsd: job.costUsd === null ? null : Number(job.costUsd),
    createdAt: job.createdAt.toISOString(),
    finishedAt: job.finishedAt?.toISOString() ?? null,
  };
}

export const jobViewSelect = {
  id: true,
  kind: true,
  status: true,
  progress: true,
  stage: true,
  attempts: true,
  maxAttempts: true,
  errorCode: true,
  errorMessage: true,
  result: true,
  costUsd: true,
  createdAt: true,
  finishedAt: true,
} as const;
