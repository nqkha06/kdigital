import "server-only";

import type { JSONContent } from "@tiptap/core";
import { z } from "zod";

import type { AiJobKind, EditorialMode, Prisma, RevisionSource, UserRole } from "@/generated/prisma/client";
import { can } from "@/server/auth/permissions";
import { persistPost } from "@/server/content/posts";
import { db } from "@/server/db";
import { briefSchema, EDITORIAL_MODES, modeInfo, type Brief } from "@/lib/editorial/brief";
import { emptyDoc, isDoc, textOf, type Outline } from "@/lib/editorial/doc";
import { ASSIST_OPS, emptyMeta, type DraftResult, type ResearchData, type SessionMeta } from "@/lib/editorial/types";
import { AiError } from "./errors";
import { enqueueJob } from "./jobs/queue";
import { parseSession } from "./session-store";
import { slugify } from "./stages/seo";

/**
 * Nghiệp vụ của AI Editorial Studio (không phụ thuộc request — Server Action/route gọi vào đây,
 * test gọi trực tiếp). Mọi hàm nhận người dùng đã đăng nhập và tự kiểm tra quyền.
 */
export interface Actor {
  id: string;
  role: UserRole;
}

function assertCan(actor: Actor, permission: "ai.use" | "content.manage") {
  if (!can(actor.role, permission)) throw new AiError("INPUT_INVALID", { message: "Bạn không có quyền thực hiện thao tác này." });
}

const MAX_DOC_CHARS = 600_000;
const AUTOSAVE_REVISION_GAP_MS = 5 * 60_000;
const KEEP_AUTOSAVE_REVISIONS = 30;

/* ------------------------------------------------------------------ Phiên */

export async function createSession(actor: Actor, args: { mode: string; postId?: string | null; topic?: string }) {
  assertCan(actor, "ai.use");
  const mode = (EDITORIAL_MODES as readonly string[]).includes(args.mode) ? (args.mode as EditorialMode) : null;
  if (!mode) throw new AiError("INPUT_INVALID", { message: "Chế độ không hợp lệ." });
  const brief: Brief = briefSchema.parse({ topic: (args.topic ?? "").trim().slice(0, 300) });

  if (args.postId) {
    const post = await db.blogPost.findUnique({ where: { id: args.postId } });
    if (!post) throw new AiError("INPUT_INVALID", { message: "Không tìm thấy bài viết." });
    // Một bài chỉ có một phiên — mở lại phiên đang có thay vì tạo bản sao.
    const existing = await db.editorialSession.findUnique({ where: { postId: post.id }, select: { id: true, mode: true } });
    if (existing) {
      if (existing.mode !== mode) await db.editorialSession.update({ where: { id: existing.id }, data: { mode, archivedAt: null } });
      return { id: existing.id, reused: true };
    }
    const content = isDoc(post.content) ? (post.content as JSONContent) : emptyDoc();
    const meta: SessionMeta = {
      seoTitle: post.seoTitle ?? "",
      seoDescription: post.seoDescription ?? "",
      slug: post.slug,
      excerpt: post.excerpt,
      categoryId: post.categoryId ?? "",
      canonicalUrl: post.canonicalUrl ?? "",
    };
    const session = await db.editorialSession.create({
      data: {
        mode,
        title: post.title,
        postId: post.id,
        postSyncedAt: post.updatedAt,
        brief: { ...brief, topic: brief.topic || post.title, categoryId: post.categoryId ?? "" } as Prisma.InputJsonValue,
        content: content as Prisma.InputJsonValue,
        meta: meta as unknown as Prisma.InputJsonValue,
        coverUrl: post.coverUrl,
        coverAlt: post.coverAlt,
        createdById: actor.id,
        revisions: { create: { version: 1, title: post.title, content: content as Prisma.InputJsonValue, source: "IMPORT", note: "Nhập từ bài viết Blog", createdById: actor.id } },
      },
      select: { id: true },
    });
    return { id: session.id, reused: false };
  }

  if (modeInfo[mode].needsPost) throw new AiError("INPUT_INVALID", { message: "Chế độ này cần chọn một bài viết có sẵn." });
  const session = await db.editorialSession.create({
    data: {
      mode,
      title: brief.topic || "Bài viết mới",
      brief: brief as Prisma.InputJsonValue,
      content: emptyDoc() as Prisma.InputJsonValue,
      meta: emptyMeta() as unknown as Prisma.InputJsonValue,
      createdById: actor.id,
    },
    select: { id: true },
  });
  return { id: session.id, reused: false };
}

/** Dữ liệu phiên gửi cho client: bỏ văn bản đầy đủ của nguồn (chỉ server cần). */
export async function getSessionView(actor: Actor, id: string) {
  assertCan(actor, "ai.use");
  const row = await db.editorialSession.findUnique({ where: { id }, include: { post: { select: { id: true, slug: true, status: true, updatedAt: true, title: true } } } });
  if (!row) return null;
  const parsed = parseSession(row);
  let research: ResearchData | null = null;
  if (parsed.research) {
    const copy: ResearchData & { texts?: Record<string, string> } = { ...parsed.research };
    delete copy.texts;
    research = copy;
  }
  return {
    id: row.id,
    mode: row.mode,
    title: row.title,
    version: row.version,
    brief: parsed.brief,
    content: parsed.content,
    outline: (row.outline ?? null) as Outline | null,
    outlineApprovedAt: row.outlineApprovedAt?.toISOString() ?? null,
    meta: { ...emptyMeta(), ...((row.meta ?? {}) as Partial<SessionMeta>) },
    research,
    review: parsed.review,
    seo: parsed.seo,
    media: parsed.media,
    coverUrl: row.coverUrl ?? "",
    coverAlt: row.coverAlt ?? "",
    post: row.post ? { id: row.post.id, slug: row.post.slug, status: row.post.status, title: row.post.title, updatedAt: row.post.updatedAt.toISOString() } : null,
    postSyncedAt: row.postSyncedAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
  };
}
export type SessionView = NonNullable<Awaited<ReturnType<typeof getSessionView>>>;

const metaSchema = z.object({
  seoTitle: z.string().trim().max(120).default(""),
  seoDescription: z.string().trim().max(300).default(""),
  slug: z.string().trim().max(120).default(""),
  excerpt: z.string().trim().max(400).default(""),
  categoryId: z.string().max(40).default(""),
  canonicalUrl: z.string().trim().max(500).default(""),
});

const outlineSchema = z.object({
  title: z.string().max(200),
  angle: z.string().max(600),
  sections: z
    .array(
      z.object({
        id: z.string().max(20),
        heading: z.string().max(160),
        points: z.array(z.string().max(400)).max(12),
        subheadings: z.array(z.string().max(160)).max(8),
        sourceIds: z.array(z.string().max(8)).max(8),
      }),
    )
    .max(20),
});

const saveSchema = z.object({
  sessionId: z.string().min(1).max(40),
  baseVersion: z.number().int().min(1),
  title: z.string().trim().max(200),
  content: z.unknown().refine(isDoc, "Nội dung không hợp lệ."),
  outline: outlineSchema.nullable(),
  meta: metaSchema,
  coverUrl: z.string().trim().max(500),
  coverAlt: z.string().trim().max(200),
  source: z.enum(["AUTOSAVE", "MANUAL"]),
  note: z.string().max(200).optional(),
});

export type SaveResult = { ok: true; version: number; savedAt: string } | { ok: false; conflict: true; serverVersion: number; message: string };

/**
 * Lưu bản làm việc với khoá lạc quan: chỉ ghi khi version trên server == baseVersion của client.
 * Hai tab/hai người sửa cùng lúc → bên sau nhận conflict và chọn tải lại hoặc ghi đè có chủ đích.
 */
export async function saveSessionContent(actor: Actor, raw: unknown): Promise<SaveResult> {
  assertCan(actor, "ai.use");
  const input = saveSchema.parse(raw);
  const contentJson = JSON.stringify(input.content);
  if (contentJson.length > MAX_DOC_CHARS) throw new AiError("INPUT_INVALID", { message: "Bài viết quá dài." });
  if (input.coverUrl && !/^https?:\/\//i.test(input.coverUrl) && !(input.coverUrl.startsWith("/") && !input.coverUrl.startsWith("//"))) {
    throw new AiError("INPUT_INVALID", { message: "Đường dẫn ảnh bìa không hợp lệ." });
  }

  return db.$transaction(async (tx) => {
    // Dàn ý bị sửa sau khi duyệt → phải duyệt lại trước khi AI viết.
    const before = await tx.editorialSession.findUnique({ where: { id: input.sessionId }, select: { outline: true } });
    const outlineChanged = input.outline !== null && stableJson(before?.outline ?? null) !== stableJson(input.outline);
    const updated = await tx.editorialSession.updateMany({
      where: { id: input.sessionId, version: input.baseVersion },
      data: {
        ...(outlineChanged ? { outlineApprovedAt: null } : {}),
        version: { increment: 1 },
        title: input.title || "Bài viết chưa đặt tên",
        content: input.content as Prisma.InputJsonValue,
        outline: (input.outline ?? undefined) as Prisma.InputJsonValue | undefined,
        meta: input.meta as Prisma.InputJsonValue,
        coverUrl: input.coverUrl || null,
        coverAlt: input.coverAlt || null,
      },
    });
    if (updated.count === 0) {
      const cur = await tx.editorialSession.findUnique({ where: { id: input.sessionId }, select: { version: true } });
      if (!cur) throw new AiError("INPUT_INVALID", { message: "Phiên biên tập đã bị xoá." });
      return { ok: false as const, conflict: true as const, serverVersion: cur.version, message: "Nội dung đã được lưu từ một tab hoặc người khác. Tải lại để xem bản mới nhất, hoặc ghi đè có chủ đích." };
    }
    const version = input.baseVersion + 1;
    const last = await tx.editorialRevision.findFirst({ where: { sessionId: input.sessionId }, orderBy: { version: "desc" }, select: { createdAt: true } });
    const due = input.source === "MANUAL" || !last || Date.now() - last.createdAt.getTime() > AUTOSAVE_REVISION_GAP_MS;
    if (due) {
      await tx.editorialRevision.create({
        data: { sessionId: input.sessionId, version, title: input.title || "Bài viết chưa đặt tên", content: input.content as Prisma.InputJsonValue, source: input.source as RevisionSource, note: input.note ?? null, createdById: actor.id },
      });
      const old = await tx.editorialRevision.findMany({ where: { sessionId: input.sessionId, source: "AUTOSAVE" }, orderBy: { version: "desc" }, skip: KEEP_AUTOSAVE_REVISIONS, select: { id: true } });
      if (old.length) await tx.editorialRevision.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });
    }
    return { ok: true as const, version, savedAt: new Date().toISOString() };
  });
}

export async function updateBrief(actor: Actor, sessionId: string, raw: unknown) {
  assertCan(actor, "ai.use");
  const parsed = briefSchema.safeParse(raw);
  if (!parsed.success) throw new AiError("INPUT_INVALID", { message: parsed.error.issues[0]?.message ?? "Cấu hình không hợp lệ." });
  await db.editorialSession.update({ where: { id: sessionId }, data: { brief: parsed.data as Prisma.InputJsonValue } });
  return parsed.data;
}

/** JSON có thứ tự khoá cố định (JSONB của Postgres không giữ thứ tự khoá). */
function stableJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableJson).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v as object).sort().map((k) => `${JSON.stringify(k)}:${stableJson((v as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(v ?? null);
}

export async function approveOutline(actor: Actor, sessionId: string, raw: unknown): Promise<Outline> {
  assertCan(actor, "ai.use");
  const outline = outlineSchema.parse(raw);
  const sections = outline.sections
    .map((s) => ({ ...s, heading: s.heading.trim(), points: s.points.map((p) => p.trim()).filter(Boolean), subheadings: s.subheadings.map((h) => h.trim()).filter(Boolean) }))
    .filter((s) => s.heading);
  if (sections.length < 2) throw new AiError("INPUT_INVALID", { message: "Dàn ý cần ít nhất 2 phần." });
  const normalized: Outline = { title: outline.title.trim(), angle: outline.angle.trim(), sections };
  await db.editorialSession.update({ where: { id: sessionId }, data: { outline: normalized as unknown as Prisma.InputJsonValue, outlineApprovedAt: new Date(), ...(normalized.title ? { title: normalized.title.slice(0, 200) } : {}) } });
  return normalized;
}

export async function listRevisions(actor: Actor, sessionId: string) {
  assertCan(actor, "ai.use");
  return db.editorialRevision.findMany({
    where: { sessionId },
    orderBy: { version: "desc" },
    take: 60,
    select: { id: true, version: true, title: true, source: true, note: true, createdAt: true, createdBy: { select: { name: true } } },
  });
}

export async function restoreRevision(actor: Actor, args: { sessionId: string; revisionId: string; baseVersion: number }) {
  assertCan(actor, "ai.use");
  const rev = await db.editorialRevision.findFirst({ where: { id: args.revisionId, sessionId: args.sessionId } });
  if (!rev) throw new AiError("INPUT_INVALID", { message: "Không tìm thấy phiên bản." });
  return replaceContent(actor, { sessionId: args.sessionId, baseVersion: args.baseVersion, title: rev.title, content: rev.content as JSONContent, source: "RESTORE", note: `Khôi phục phiên bản ${rev.version}` });
}

/** Thay toàn bộ nội dung (áp dụng bản nháp AI, khôi phục) — lưu bản hiện tại thành revision trước. */
async function replaceContent(actor: Actor, args: { sessionId: string; baseVersion: number; title?: string; content: JSONContent; source: RevisionSource; note: string }): Promise<SaveResult> {
  return db.$transaction(async (tx) => {
    const cur = await tx.editorialSession.findUnique({ where: { id: args.sessionId }, select: { version: true, title: true, content: true } });
    if (!cur) throw new AiError("INPUT_INVALID", { message: "Phiên biên tập đã bị xoá." });
    if (cur.version !== args.baseVersion) {
      return { ok: false as const, conflict: true as const, serverVersion: cur.version, message: "Nội dung vừa thay đổi. Tải lại rồi thử lại." };
    }
    const hasSnapshot = await tx.editorialRevision.findUnique({ where: { sessionId_version: { sessionId: args.sessionId, version: cur.version } }, select: { id: true } });
    if (!hasSnapshot && textOf(cur.content as JSONContent).trim()) {
      await tx.editorialRevision.create({ data: { sessionId: args.sessionId, version: cur.version, title: cur.title, content: cur.content as Prisma.InputJsonValue, source: "AUTOSAVE", note: "Trước khi thay nội dung", createdById: actor.id } });
    }
    const version = cur.version + 1;
    await tx.editorialSession.update({ where: { id: args.sessionId }, data: { version, content: args.content as Prisma.InputJsonValue, ...(args.title ? { title: args.title } : {}) } });
    await tx.editorialRevision.create({ data: { sessionId: args.sessionId, version, title: args.title ?? cur.title, content: args.content as Prisma.InputJsonValue, source: args.source, note: args.note, createdById: actor.id } });
    return { ok: true as const, version, savedAt: new Date().toISOString() };
  });
}

/** Áp dụng bản nháp AI (replace: thay toàn bộ; append: nối vào cuối). Không bao giờ tự chạy — người dùng bấm. */
export async function applyDraft(actor: Actor, args: { sessionId: string; jobId: string; baseVersion: number; mode: "replace" | "append" }) {
  assertCan(actor, "ai.use");
  const job = await db.aiJob.findFirst({ where: { id: args.jobId, sessionId: args.sessionId, kind: "DRAFT", status: "SUCCEEDED" }, select: { id: true, result: true } });
  const result = job?.result as DraftResult | null;
  if (!job || !result?.doc) throw new AiError("INPUT_INVALID", { message: "Không tìm thấy bản nháp hoàn chỉnh." });
  let content = result.doc;
  if (args.mode === "append") {
    const cur = await db.editorialSession.findUnique({ where: { id: args.sessionId }, select: { content: true } });
    const existing = isDoc(cur?.content) ? (cur!.content as JSONContent) : emptyDoc();
    content = { type: "doc", content: [...(existing.content ?? []), ...(result.doc.content ?? [])] };
  }
  const label = result.op === "write" ? "Áp dụng bản nháp AI" : result.op === "rewrite" ? "Áp dụng bản viết lại của AI" : "Áp dụng bản cải thiện của AI";
  const saved = await replaceContent(actor, { sessionId: args.sessionId, baseVersion: args.baseVersion, content, source: "AI_DRAFT", note: label });
  if (saved.ok) await markJobApplied(actor, job.id);
  return saved;
}

/** Đánh dấu đề xuất của job đã được áp dụng (để không hỏi lại khi mở lại phiên). */
export async function markJobApplied(actor: Actor, jobId: string) {
  assertCan(actor, "ai.use");
  await db.$executeRaw`UPDATE "AiJob" SET "result" = jsonb_set(COALESCE("result", '{}'::jsonb), '{appliedAt}', to_jsonb(${new Date().toISOString()}::text)), "updatedAt" = now() WHERE "id" = ${jobId} AND "status" = 'SUCCEEDED'`;
}

export async function removeSource(actor: Actor, sessionId: string, sourceId: string) {
  assertCan(actor, "ai.use");
  const { updateWorkerColumns } = await import("./session-store");
  await updateWorkerColumns(sessionId, (cur) => {
    const research = cur.research as (ResearchData & { texts?: Record<string, string> }) | null;
    if (!research) return {};
    const texts = { ...(research.texts ?? {}) };
    delete texts[sourceId];
    return { research: { ...research, sources: research.sources.filter((s) => s.id !== sourceId), texts } };
  });
}

/* ------------------------------------------------------------------ Job */

const startSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("RESEARCH") }),
  z.object({ kind: z.literal("OUTLINE") }),
  z.object({ kind: z.literal("DRAFT"), op: z.enum(["write", "rewrite", "improve"]) }),
  z.object({
    kind: z.literal("SECTION"),
    op: z.enum(["regenerate", "expand", "rewrite", "improve"]),
    heading: z.string().max(200),
    markdown: z.string().max(30_000),
    instruction: z.string().max(1000).default(""),
  }),
  z.object({ kind: z.literal("REVIEW") }),
  z.object({ kind: z.literal("SEO") }),
  z.object({ kind: z.literal("IMAGE_CONCEPTS") }),
  z.object({
    kind: z.literal("IMAGE"),
    conceptId: z.string().max(40),
    prompt: z.string().trim().min(10, "Prompt ảnh quá ngắn.").max(3000),
    alt: z.string().trim().max(200),
    size: z.enum(["1536x1024", "1024x1024", "1024x1536"]),
    feedback: z.string().trim().max(800).default(""),
  }),
  z.object({
    kind: z.literal("ASSIST"),
    op: z.enum(Object.keys(ASSIST_OPS) as [keyof typeof ASSIST_OPS, ...(keyof typeof ASSIST_OPS)[]]),
    text: z.string().min(1).max(6000),
    context: z.string().max(3000).default(""),
    tone: z.string().max(40).default(""),
  }),
]);

export async function startJob(actor: Actor, args: { sessionId: string; idempotencyKey: string; params: unknown }) {
  assertCan(actor, "ai.use");
  const parsed = startSchema.safeParse(args.params);
  if (!parsed.success) throw new AiError("INPUT_INVALID", { message: parsed.error.issues[0]?.message ?? "Tham số không hợp lệ." });
  const p = parsed.data;
  const session = await db.editorialSession.findUnique({ where: { id: args.sessionId }, select: { id: true, version: true, outline: true, outlineApprovedAt: true } });
  if (!session) throw new AiError("INPUT_INVALID", { message: "Không tìm thấy phiên biên tập." });

  let input: Record<string, unknown> = { sessionId: session.id };
  let maxAttempts = 3;
  switch (p.kind) {
    case "DRAFT":
      if (p.op === "write") {
        if (!session.outline || !session.outlineApprovedAt) throw new AiError("INPUT_INVALID", { message: "Duyệt dàn ý trước khi viết bài." });
        input = { ...input, op: "write", outline: session.outline };
      } else input = { ...input, op: p.op, version: session.version };
      break;
    case "SECTION":
      input = { ...input, op: p.op, heading: p.heading, markdown: p.markdown, instruction: p.instruction };
      break;
    case "REVIEW":
    case "SEO":
    case "IMAGE_CONCEPTS":
      input = { ...input, version: session.version };
      break;
    case "IMAGE":
      input = { ...input, conceptId: p.conceptId, prompt: p.prompt, alt: p.alt, size: p.size, feedback: p.feedback };
      maxAttempts = 2;
      break;
    case "ASSIST":
      input = { ...input, op: p.op, text: p.text, context: p.context, tone: p.tone };
      break;
  }
  return enqueueJob({ kind: p.kind as AiJobKind, sessionId: session.id, userId: actor.id, input, idempotencyKey: args.idempotencyKey, maxAttempts });
}

/* ------------------------------------------------------------------ Lưu sang Blog */

/**
 * Ghi phiên sang BlogPost. publish=true chỉ khi người dùng xác nhận trong hộp thoại (confirmPublish).
 * Phát hiện chỉnh sửa song song ở form Blog qua postSyncedAt (trừ khi người dùng chọn ghi đè).
 */
export async function saveToBlog(actor: Actor, args: { sessionId: string; publish: boolean; confirmPublish: boolean; overwrite: boolean }) {
  assertCan(actor, "ai.use");
  assertCan(actor, "content.manage");
  if (args.publish && !args.confirmPublish) throw new AiError("INPUT_INVALID", { message: "Cần xác nhận trước khi xuất bản." });
  const row = await db.editorialSession.findUnique({ where: { id: args.sessionId } });
  if (!row) throw new AiError("INPUT_INVALID", { message: "Không tìm thấy phiên biên tập." });
  const s = parseSession(row);
  const meta: SessionMeta = { ...emptyMeta(), ...((row.meta ?? {}) as Partial<SessionMeta>) };
  const title = row.title.trim();
  const slug = slugify(meta.slug || title);
  const excerpt = (meta.excerpt || textOf(s.content).replace(/\s+/g, " ").trim().slice(0, 300)).slice(0, 400);
  if (!title) throw new AiError("INPUT_INVALID", { message: "Bài viết chưa có tiêu đề." });
  if (slug.length < 2) throw new AiError("INPUT_INVALID", { message: "Slug không hợp lệ — đặt slug trong tab SEO." });
  if (!excerpt) throw new AiError("INPUT_INVALID", { message: "Thêm tóm tắt (tab SEO) trước khi lưu." });
  const canonical = meta.canonicalUrl.trim();
  if (canonical && !/^https?:\/\//i.test(canonical)) throw new AiError("INPUT_INVALID", { message: "URL chuẩn phải bắt đầu bằng https://" });

  let categoryId: string | null = meta.categoryId || s.brief.categoryId || null;
  if (categoryId && !(await db.blogCategory.findUnique({ where: { id: categoryId }, select: { id: true } }))) categoryId = null;

  let status: "DRAFT" | "PUBLISHED" = args.publish ? "PUBLISHED" : "DRAFT";
  let publishedAt: Date | null = null;
  if (row.postId) {
    const post = await db.blogPost.findUnique({ where: { id: row.postId }, select: { status: true, publishedAt: true } });
    // "Lưu nháp" từ Studio không gỡ bài đang xuất bản; muốn gỡ thì làm ở form Blog.
    // Bài đang xuất bản: mọi thay đổi hiển thị ngay nên cũng phải được xác nhận.
    if (post?.status === "PUBLISHED") {
      if (!args.confirmPublish) throw new AiError("INPUT_INVALID", { message: "Bài đang xuất bản: thay đổi sẽ hiển thị ngay trên website. Xác nhận để cập nhật." });
      status = "PUBLISHED";
    }
    publishedAt = post?.publishedAt ?? null;
  }

  const res = await persistPost(
    { id: actor.id },
    {
      id: row.postId ?? undefined,
      title: title.slice(0, 200),
      slug,
      excerpt,
      categoryId,
      content: s.content,
      coverUrl: row.coverUrl,
      coverAlt: row.coverAlt,
      canonicalUrl: canonical || null,
      status,
      publishedAt,
      seoTitle: meta.seoTitle || null,
      seoDescription: meta.seoDescription || null,
    },
    { expectedUpdatedAt: row.postId && !args.overwrite ? row.postSyncedAt : null },
  );
  if (!res.ok) return res;
  await db.editorialSession.update({ where: { id: row.id }, data: { postId: res.id, postSyncedAt: res.updatedAt, meta: { ...meta, slug } as unknown as Prisma.InputJsonValue } });
  return { ...res, status };
}
