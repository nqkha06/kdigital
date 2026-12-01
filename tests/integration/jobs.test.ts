import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";

import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import { AiError } from "@/server/ai/errors";
import { cancelJob, enqueueJob, retryJob } from "@/server/ai/jobs/queue";
import { claimJob, executeJob, recoverStaleJobs } from "@/server/ai/jobs/worker";
import type { JobHandler } from "@/server/ai/jobs/context";
import { generateObject } from "@/server/ai/llm";
import { db } from "@/server/db";
import { hasTestDb, key, makeUser, resetDb } from "../helpers/db";
import { calls, installFake, resetFake } from "../helpers/fake";

const W = "test-worker";

describe("hàng đợi & worker", { skip: !hasTestDb && "cần TEST_DATABASE_URL" }, () => {
  let userId: string;
  before(async () => resetDb());
  beforeEach(async () => {
    await db.aiUsage.deleteMany();
    await db.aiJob.deleteMany();
    userId = (await makeUser("EDITOR")).id;
  });
  after(async () => {
    resetFake();
    await db.$disconnect();
  });

  test("idempotency: cùng khoá trả về cùng job; khoá dùng cho thao tác khác bị từ chối", async () => {
    const k = key();
    const a = await enqueueJob({ kind: "REVIEW", sessionId: null, userId, input: { x: 1 }, idempotencyKey: k });
    const b = await enqueueJob({ kind: "REVIEW", sessionId: null, userId, input: { x: 1 }, idempotencyKey: k });
    assert.equal(a.job.id, b.job.id);
    assert.equal(b.reused, true);
    await assert.rejects(enqueueJob({ kind: "SEO", sessionId: null, userId, input: {}, idempotencyKey: k }), (e) => e instanceof AiError && e.code === "CONFLICT");
    assert.equal(await db.aiJob.count(), 1);
  });

  test("job trùng (cùng input) gửi đồng thời chỉ tạo một job", async () => {
    const results = await Promise.all(Array.from({ length: 6 }, () => enqueueJob({ kind: "SEO", sessionId: null, userId, input: { v: 7 }, idempotencyKey: key() })));
    assert.equal(new Set(results.map((r) => r.job.id)).size, 1);
    assert.equal(await db.aiJob.count(), 1);
  });

  test("giới hạn số job đang chạy và số job mỗi giờ", async () => {
    process.env.AI_MAX_ACTIVE_JOBS_PER_USER = "2";
    try {
      await enqueueJob({ kind: "SEO", sessionId: null, userId, input: { n: 1 }, idempotencyKey: key() });
      await enqueueJob({ kind: "SEO", sessionId: null, userId, input: { n: 2 }, idempotencyKey: key() });
      await assert.rejects(enqueueJob({ kind: "SEO", sessionId: null, userId, input: { n: 3 }, idempotencyKey: key() }), (e) => e instanceof AiError && e.code === "LIMIT_EXCEEDED");
    } finally {
      process.env.AI_MAX_ACTIVE_JOBS_PER_USER = "20";
    }
    process.env.AI_USER_JOBS_PER_HOUR = "2";
    try {
      await assert.rejects(enqueueJob({ kind: "SEO", sessionId: null, userId, input: { n: 4 }, idempotencyKey: key() }), (e) => e instanceof AiError && e.code === "LIMIT_EXCEEDED");
    } finally {
      process.env.AI_USER_JOBS_PER_HOUR = "200";
    }
  });

  test("huỷ job đang chờ → CANCELLED, worker không nhận", async () => {
    const { job } = await enqueueJob({ kind: "SEO", sessionId: null, userId, input: {}, idempotencyKey: key() });
    assert.equal(await cancelJob(job.id, { id: userId, isAdmin: false }), "CANCELLED");
    assert.equal(await claimJob(W), null);
    const other = await makeUser("EDITOR");
    const { job: j2 } = await enqueueJob({ kind: "SEO", sessionId: null, userId, input: { z: 1 }, idempotencyKey: key() });
    await assert.rejects(cancelJob(j2.id, { id: other.id, isAdmin: false }));
  });

  test("huỷ job đang chạy: worker ngắt tác vụ qua AbortSignal (heartbeat)", async () => {
    const { job } = await enqueueJob({ kind: "SEO", sessionId: null, userId, input: {}, idempotencyKey: key() });
    const claimed = (await claimJob(W))!;
    const handler: JobHandler = (ctx) =>
      new Promise((_res, rej) => {
        ctx.signal.addEventListener("abort", () => rej(ctx.signal.reason));
      });
    const run = executeJob(claimed, W, { SEO: handler });
    await new Promise((r) => setTimeout(r, 300));
    assert.equal(await cancelJob(job.id, { id: userId, isAdmin: false }), "CANCELLING");
    assert.equal(await run, "CANCELLED");
    assert.equal((await db.aiJob.findUniqueOrThrow({ where: { id: job.id } })).status, "CANCELLED");
  });

  test("lỗi tạm thời → thử lại có backoff, giữ checkpoint; hết lượt → FAILED", async () => {
    const { job } = await enqueueJob({ kind: "DRAFT", sessionId: null, userId, input: {}, idempotencyKey: key(), maxAttempts: 2 });
    let runs = 0;
    const handler: JobHandler = async (ctx) => {
      runs++;
      if (runs === 1) {
        await ctx.checkpoint({ sections: [{ id: "s1" }] });
        throw new AiError("RATE_LIMITED", { retryAfterMs: 1000 });
      }
      assert.deepEqual(ctx.job.result, { sections: [{ id: "s1" }] });
      throw new AiError("PROVIDER_UNAVAILABLE");
    };
    assert.equal(await executeJob((await claimJob(W))!, W, { DRAFT: handler }), "QUEUED");
    const queued = await db.aiJob.findUniqueOrThrow({ where: { id: job.id } });
    assert.equal(queued.status, "QUEUED");
    assert.ok(queued.runAfter.getTime() > Date.now() + 5000, "phải có backoff");
    assert.equal(await claimJob(W), null, "chưa đến hạn chạy lại");
    await db.aiJob.update({ where: { id: job.id }, data: { runAfter: new Date() } });
    assert.equal(await executeJob((await claimJob(W))!, W, { DRAFT: handler }), "FAILED");
    const failed = await db.aiJob.findUniqueOrThrow({ where: { id: job.id } });
    assert.equal(failed.errorCode, "PROVIDER_UNAVAILABLE");
    assert.equal(failed.attempts, 2);
  });

  test("lỗi không tạm thời → FAILED ngay; chạy lại tạo job mới tiếp tục từ checkpoint", async () => {
    const { job } = await enqueueJob({ kind: "DRAFT", sessionId: null, userId, input: { a: 1 }, idempotencyKey: key() });
    const handler: JobHandler = async (ctx) => {
      await ctx.checkpoint({ sections: [{ id: "s1" }] });
      throw new AiError("PROVIDER_AUTH");
    };
    assert.equal(await executeJob((await claimJob(W))!, W, { DRAFT: handler }), "FAILED");
    const retry = await retryJob(job.id, userId, key());
    const next = await db.aiJob.findUniqueOrThrow({ where: { id: retry.job.id } });
    assert.equal((next.input as Record<string, unknown>).resumeFromJobId, job.id);
  });

  test("job mồ côi (instance chết) được trả về hàng đợi", async () => {
    const { job } = await enqueueJob({ kind: "SEO", sessionId: null, userId, input: { o: 1 }, idempotencyKey: key() });
    await claimJob(W);
    await db.aiJob.update({ where: { id: job.id }, data: { lockedAt: new Date(Date.now() - 10 * 60_000) } });
    assert.equal(await recoverStaleJobs(), 1);
    assert.equal((await db.aiJob.findUniqueOrThrow({ where: { id: job.id } })).status, "QUEUED");
  });

  test("structured output sai → sửa 1 lần; sai tiếp → INVALID_OUTPUT (không retry); mỗi lần gọi đều ghi usage", async () => {
    const schema = z.object({ title: z.string().max(10) });
    const ctx = { jobId: null, userId, signal: new AbortController().signal };
    installFake({ structured: { t: [{ title: "quá dài hơn mười ký tự" }, { title: "ngắn" }] } });
    assert.deepEqual(await generateObject("seo", schema, { ctx, system: "s", prompt: "p", schemaName: "t" }), { title: "ngắn" });
    assert.equal(calls.length, 2);
    assert.ok(String((calls[1].req as { repair?: { feedback: string } }).repair?.feedback).includes("title"));
    installFake({ structured: { t: ["không phải json", "vẫn không phải"] } });
    await assert.rejects(generateObject("seo", schema, { ctx, system: "s", prompt: "p", schemaName: "t" }), (e) => e instanceof AiError && e.code === "INVALID_OUTPUT" && !e.retryable);
    assert.equal(await db.aiUsage.count({ where: { userId } }), 4);
  });

  test("bị cắt do max_tokens → thử lại với giới hạn gấp đôi; từ chối → REFUSED", async () => {
    const schema = z.object({ a: z.string() });
    const ctx = { jobId: null, userId, signal: new AbortController().signal };
    installFake({ structured: { t: [{ __stop: "max_tokens", text: '{"a":' }, { a: "ok" }] } });
    assert.deepEqual(await generateObject("seo", schema, { ctx, system: "s", prompt: "p", schemaName: "t", maxOutputTokens: 100 }), { a: "ok" });
    assert.equal((calls[1].req as { maxOutputTokens: number }).maxOutputTokens, 200);
    installFake({ structured: { t: { __stop: "refusal" } } });
    await assert.rejects(generateObject("seo", schema, { ctx, system: "s", prompt: "p", schemaName: "t" }), (e) => e instanceof AiError && e.code === "REFUSED");
  });

  test("ngân sách: vượt ngân sách tháng → chặn trước khi gọi nhà cung cấp; hạn mức ảnh", async () => {
    await db.aiUsage.create({ data: { userId, task: "x", provider: "anthropic", model: "m", costUsd: new Prisma.Decimal(49.99) } });
    installFake({ structured: { t: { a: "x" } } });
    const ctx = { jobId: null, userId, signal: new AbortController().signal };
    await assert.rejects(generateObject("draft", z.object({ a: z.string() }), { ctx, system: "s", prompt: "p".repeat(5000), schemaName: "t" }), (e) => e instanceof AiError && e.code === "BUDGET_EXCEEDED");
    assert.equal(calls.length, 0, "không được gọi nhà cung cấp");
    await assert.rejects(enqueueJob({ kind: "SEO", sessionId: null, userId, input: { b: 1 }, idempotencyKey: key() }).then(async () => {
      await db.aiUsage.create({ data: { userId, task: "x", provider: "anthropic", model: "m", costUsd: new Prisma.Decimal(1) } });
      return enqueueJob({ kind: "SEO", sessionId: null, userId, input: { b: 2 }, idempotencyKey: key() });
    }), (e) => e instanceof AiError && e.code === "BUDGET_EXCEEDED");

    await db.aiUsage.deleteMany();
    await db.aiUsage.create({ data: { userId, task: "image", provider: "openai", model: "m", images: 10 } });
    const { generateImage } = await import("@/server/ai/llm");
    await assert.rejects(generateImage({ prompt: "p", size: "1024x1024", ctx }), (e) => e instanceof AiError && e.code === "BUDGET_EXCEEDED");
  });
});
