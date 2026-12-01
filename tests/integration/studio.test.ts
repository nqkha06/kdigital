import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import { AiError } from "@/server/ai/errors";
import * as studio from "@/server/ai/studio";
import { persistPost } from "@/server/content/posts";
import { db } from "@/server/db";
import { hasTestDb, key, makeUser, resetDb } from "../helpers/db";

const doc = (t: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] });
const meta = { seoTitle: "", seoDescription: "", slug: "", excerpt: "Tóm tắt", categoryId: "", canonicalUrl: "" };

describe("Studio: quyền, phiên bản, lưu sang Blog", { skip: !hasTestDb && "cần TEST_DATABASE_URL" }, () => {
  before(async () => resetDb());
  after(async () => db.$disconnect());

  test("phân quyền: SALES không dùng được; EDITOR dùng được; chế độ cần bài có sẵn", async () => {
    const sales = await makeUser("SALES");
    const editor = await makeUser("EDITOR");
    await assert.rejects(studio.createSession(sales, { mode: "TOPIC", topic: "x" }), AiError);
    await assert.rejects(studio.startJob(sales, { sessionId: "x", idempotencyKey: key(), params: { kind: "REVIEW" } }), AiError);
    await assert.rejects(studio.createSession(editor, { mode: "REWRITE" }), (e) => e instanceof AiError && /bài viết có sẵn/.test(e.message));
    await assert.rejects(studio.createSession(editor, { mode: "HACK" }), AiError);
    const s = await studio.createSession(editor, { mode: "TOPIC", topic: "Chọn hosting" });
    assert.ok(s.id);
    // Không viết được khi chưa duyệt dàn ý.
    await assert.rejects(studio.startJob(editor, { sessionId: s.id, idempotencyKey: key(), params: { kind: "DRAFT", op: "write" } }), /Duyệt dàn ý/);
    await assert.rejects(studio.startJob(editor, { sessionId: s.id, idempotencyKey: key(), params: { kind: "IMAGE", conceptId: "c", prompt: "ngắn", alt: "", size: "1024x1024" } }), AiError);
  });

  test("autosave có khoá phiên bản: bản cũ bị từ chối (conflict), không mất dữ liệu", async () => {
    const editor = await makeUser("EDITOR");
    const { id } = await studio.createSession(editor, { mode: "TOPIC", topic: "A" });
    const base = { sessionId: id, title: "T", outline: null, meta, coverUrl: "", coverAlt: "", source: "AUTOSAVE" as const };
    const a = await studio.saveSessionContent(editor, { ...base, baseVersion: 1, content: doc("tab A") });
    assert.deepEqual(a.ok && a.version, 2);
    const b = await studio.saveSessionContent(editor, { ...base, baseVersion: 1, content: doc("tab B cũ") });
    assert.equal(b.ok, false);
    assert.equal(!b.ok && b.serverVersion, 2);
    const row = await db.editorialSession.findUniqueOrThrow({ where: { id } });
    assert.equal(JSON.stringify(row.content).includes("tab A"), true);
    // URL ảnh bìa nguy hiểm bị chặn.
    await assert.rejects(studio.saveSessionContent(editor, { ...base, baseVersion: 2, content: doc("x"), coverUrl: "javascript:alert(1)" }), AiError);
  });

  test("lịch sử: autosave gộp, lưu thủ công luôn tạo bản; khôi phục phiên bản", async () => {
    const editor = await makeUser("EDITOR");
    const { id } = await studio.createSession(editor, { mode: "TOPIC", topic: "B" });
    const base = { sessionId: id, title: "T", outline: null, meta, coverUrl: "", coverAlt: "" };
    await studio.saveSessionContent(editor, { ...base, baseVersion: 1, content: doc("v2"), source: "AUTOSAVE" });
    await studio.saveSessionContent(editor, { ...base, baseVersion: 2, content: doc("v3"), source: "AUTOSAVE" });
    await studio.saveSessionContent(editor, { ...base, baseVersion: 3, content: doc("v4"), source: "MANUAL", note: "mốc" });
    const revs = await studio.listRevisions(editor, id);
    assert.deepEqual(
      revs.map((r) => r.version),
      [4, 2],
    );
    const v2 = revs.find((r) => r.version === 2)!;
    const restored = await studio.restoreRevision(editor, { sessionId: id, revisionId: v2.id, baseVersion: 4 });
    assert.ok(restored.ok);
    const row = await db.editorialSession.findUniqueOrThrow({ where: { id } });
    assert.ok(JSON.stringify(row.content).includes("v2"));
    const stale = await studio.restoreRevision(editor, { sessionId: id, revisionId: v2.id, baseVersion: 4 });
    assert.equal(stale.ok, false);
  });

  test("lưu sang Blog: nháp; xuất bản cần xác nhận; phát hiện sửa song song ở form Blog", async () => {
    const editor = await makeUser("EDITOR");
    const { id } = await studio.createSession(editor, { mode: "TOPIC", topic: "Bài thử" });
    await studio.saveSessionContent(editor, { sessionId: id, baseVersion: 1, title: "Bài thử nghiệm", content: doc("Nội dung"), outline: null, meta, coverUrl: "", coverAlt: "", source: "MANUAL" });
    const draft = await studio.saveToBlog(editor, { sessionId: id, publish: false, confirmPublish: false, overwrite: false });
    assert.ok(draft.ok);
    const post = await db.blogPost.findUniqueOrThrow({ where: { id: draft.ok ? draft.id : "" } });
    assert.equal(post.status, "DRAFT");
    assert.equal(post.slug, "bai-thu-nghiem");

    await assert.rejects(studio.saveToBlog(editor, { sessionId: id, publish: true, confirmPublish: false, overwrite: false }), /xác nhận/i);
    const pub = await studio.saveToBlog(editor, { sessionId: id, publish: true, confirmPublish: true, overwrite: false });
    assert.ok(pub.ok && pub.status === "PUBLISHED");
    // Bài đã xuất bản: lưu tiếp cũng phải xác nhận.
    await assert.rejects(studio.saveToBlog(editor, { sessionId: id, publish: false, confirmPublish: false, overwrite: false }), /xác nhận/i);

    // Người khác sửa ở form Blog → Studio phát hiện xung đột, không ghi đè.
    await db.blogPost.update({ where: { id: post.id }, data: { title: "Sửa ở form Blog" } });
    const conflict = await studio.saveToBlog(editor, { sessionId: id, publish: false, confirmPublish: true, overwrite: false });
    assert.equal(!conflict.ok && "conflict" in conflict && conflict.conflict, true);
    assert.equal((await db.blogPost.findUniqueOrThrow({ where: { id: post.id } })).title, "Sửa ở form Blog");
    const forced = await studio.saveToBlog(editor, { sessionId: id, publish: false, confirmPublish: true, overwrite: true });
    assert.ok(forced.ok);
    assert.equal((await db.blogPost.findUniqueOrThrow({ where: { id: post.id } })).title, "Bài thử nghiệm");
  });

  test("SALES không lưu được bài; persistPost vẫn chặn xuất bản bài rỗng", async () => {
    const editor = await makeUser("EDITOR");
    const { id } = await studio.createSession(editor, { mode: "TOPIC", topic: "x" });
    const sales = await makeUser("SALES");
    await assert.rejects(studio.saveToBlog(sales, { sessionId: id, publish: false, confirmPublish: false, overwrite: false }), AiError);
    const r = await persistPost(editor, { title: "Rỗng", slug: "rong", excerpt: "x", categoryId: null, content: { type: "doc", content: [] }, coverUrl: null, coverAlt: null, canonicalUrl: null, status: "PUBLISHED", publishedAt: null, seoTitle: null, seoDescription: null });
    assert.equal(r.ok, false);
  });

  test("mở studio từ bài có sẵn: nhập nội dung, một bài chỉ một phiên", async () => {
    const editor = await makeUser("EDITOR");
    const post = await db.blogPost.create({ data: { slug: `co-san-${key().slice(0, 6)}`, title: "Có sẵn", excerpt: "e", content: doc("cũ"), contentHtml: "<p>cũ</p>", status: "PUBLISHED", publishedAt: new Date() } });
    const a = await studio.createSession(editor, { mode: "IMPROVE", postId: post.id });
    const b = await studio.createSession(editor, { mode: "SEO", postId: post.id });
    assert.equal(a.id, b.id);
    const view = await studio.getSessionView(editor, a.id);
    assert.equal(view?.mode, "SEO");
    assert.ok(JSON.stringify(view?.content).includes("cũ"));
    assert.equal(view?.meta.slug, post.slug);
  });
});
