"use server";

import { redirect } from "next/navigation";

import { audit } from "@/server/audit";
import { can, getCurrentUser } from "@/server/auth";
import { isAiError } from "@/server/ai/errors";
import { cancelJob, retryJob } from "@/server/ai/jobs/queue";
import * as studio from "@/server/ai/studio";
import { logger } from "@/server/logger";
import { getRequestMeta } from "@/server/request-meta";
import { refreshContent } from "../admin/content/server";

/**
 * Server Actions của Studio — lớp mỏng: xác thực, gọi nghiệp vụ (src/server/ai/studio.ts),
 * ghi nhật ký thao tác, chuyển lỗi thành thông điệp tiếng Việt.
 */
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; code: string; message: string };

async function actor() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!can(user.role, "ai.use")) return null;
  return user;
}

async function wrap<T>(name: string, fn: (user: NonNullable<Awaited<ReturnType<typeof actor>>>) => Promise<T>): Promise<ActionResult<T>> {
  const user = await actor();
  if (!user) return { ok: false, code: "FORBIDDEN", message: "Bạn không có quyền dùng AI Editorial Studio." };
  try {
    return { ok: true, data: await fn(user) };
  } catch (e) {
    if (isAiError(e)) return { ok: false, code: e.code, message: e.message };
    if (e && typeof e === "object" && "issues" in e) return { ok: false, code: "INPUT_INVALID", message: "Dữ liệu gửi lên không hợp lệ." };
    logger.error("ai.studio.action_failed", { action: name, error: e as Error });
    return { ok: false, code: "INTERNAL", message: "Có lỗi xảy ra. Vui lòng thử lại." };
  }
}

async function log(userId: string, action: string, entityId: string, metadata?: Record<string, unknown>) {
  const { ipHash } = await getRequestMeta();
  await audit({ actorId: userId, action, entityType: "EditorialSession", entityId, metadata, ipHash });
}

/** Form ở trang /admin/studio: tạo phiên rồi chuyển vào workspace. */
export async function createSessionAction(_prev: ActionResult<undefined> | undefined, formData: FormData): Promise<ActionResult<undefined>> {
  const res = await wrap("create", async (user) => {
    const created = await studio.createSession(user, {
      mode: String(formData.get("mode") ?? ""),
      postId: (formData.get("postId") as string | null) || null,
      topic: String(formData.get("topic") ?? ""),
    });
    if (!created.reused) await log(user.id, "ai.session_created", created.id, { mode: formData.get("mode") });
    return created.id;
  });
  if (res.ok) redirect(`/admin/studio/${res.data}`);
  return res;
}

export async function saveSessionAction(payload: unknown) {
  return wrap("save", (user) => studio.saveSessionContent(user, payload));
}

export async function updateBriefAction(sessionId: string, brief: unknown) {
  return wrap("brief", (user) => studio.updateBrief(user, sessionId, brief));
}

export async function approveOutlineAction(sessionId: string, outline: unknown) {
  return wrap("outline", async (user) => {
    const normalized = await studio.approveOutline(user, sessionId, outline);
    await log(user.id, "ai.outline_approved", sessionId);
    return normalized;
  });
}

export async function startJobAction(sessionId: string, idempotencyKey: string, params: unknown) {
  return wrap("start_job", async (user) => {
    const res = await studio.startJob(user, { sessionId, idempotencyKey, params });
    if (!res.reused) await log(user.id, "ai.job_started", sessionId, { jobId: res.job.id, kind: (params as { kind?: string })?.kind });
    return res.job.id;
  });
}

export async function cancelJobAction(jobId: string) {
  return wrap("cancel_job", async (user) => {
    const r = await cancelJob(jobId, { id: user.id, isAdmin: user.role === "ADMIN" });
    await log(user.id, "ai.job_cancelled", jobId, { result: r });
    return r;
  });
}

export async function retryJobAction(jobId: string, idempotencyKey: string) {
  return wrap("retry_job", async (user) => (await retryJob(jobId, user.id, idempotencyKey)).job.id);
}

export async function applyDraftAction(args: { sessionId: string; jobId: string; baseVersion: number; mode: "replace" | "append" }) {
  return wrap("apply_draft", async (user) => {
    const r = await studio.applyDraft(user, args);
    if (r.ok) await log(user.id, "ai.draft_applied", args.sessionId, { jobId: args.jobId, mode: args.mode });
    return r;
  });
}

export async function markAppliedAction(jobId: string) {
  return wrap("mark_applied", (user) => studio.markJobApplied(user, jobId));
}

export async function listRevisionsAction(sessionId: string) {
  return wrap("revisions", async (user) =>
    (await studio.listRevisions(user, sessionId)).map((r) => ({ ...r, createdAt: r.createdAt.toISOString(), author: r.createdBy?.name ?? null, createdBy: undefined })),
  );
}

export async function restoreRevisionAction(args: { sessionId: string; revisionId: string; baseVersion: number }) {
  return wrap("restore", async (user) => {
    const r = await studio.restoreRevision(user, args);
    if (r.ok) await log(user.id, "ai.revision_restored", args.sessionId, { revisionId: args.revisionId });
    return r;
  });
}

export async function removeSourceAction(sessionId: string, sourceId: string) {
  return wrap("remove_source", (user) => studio.removeSource(user, sessionId, sourceId));
}

export async function saveToBlogAction(args: { sessionId: string; publish: boolean; confirmPublish: boolean; overwrite: boolean }) {
  return wrap("save_to_blog", async (user) => {
    const r = await studio.saveToBlog(user, args);
    if (r.ok) {
      const { ipHash } = await getRequestMeta();
      await audit({ actorId: user.id, action: r.created ? "content.created" : "content.updated", entityType: "BlogPost", entityId: r.id, metadata: { slug: r.slug, status: r.status, via: "ai-studio", sessionId: args.sessionId }, ipHash });
      if (args.publish || r.status === "PUBLISHED") await log(user.id, "ai.post_published", args.sessionId, { postId: r.id });
      refreshContent("blog", `post:${r.slug}`, ...(r.oldSlug && r.oldSlug !== r.slug ? [`post:${r.oldSlug}` as const] : []));
    }
    return r;
  });
}
