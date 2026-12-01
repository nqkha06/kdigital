import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { normalizeSearch } from "@/lib/search-text";
import { db } from "@/server/db";
import { seedTemplatesCatalog } from "../../prisma/seed-templates";
import { seedTemplates } from "../../prisma/seed-data/templates";
import { hasTestDb } from "../helpers/db";

const skip = !hasTestDb && "Cần TEST_DATABASE_URL";

async function clear() {
  await db.$executeRawUnsafe(`TRUNCATE "TemplateImage", "Template", "TemplateCategory" RESTART IDENTITY CASCADE`);
}

before(async () => { if (hasTestDb) await clear(); });
after(async () => { if (hasTestDb) await clear(); });

test("seed kho mẫu tạo đủ mẫu, ảnh và chạy lại không nhân đôi", { skip }, async () => {
  await seedTemplatesCatalog(db);
  await seedTemplatesCatalog(db);
  assert.equal(await db.template.count(), seedTemplates.length);
  assert.equal(await db.templateImage.count(), seedTemplates.reduce((n, t) => n + t.images.length, 0));
  const nep = await db.template.findUniqueOrThrow({ where: { slug: "nep-wear" }, include: { images: true } });
  assert.equal(nep.isPublished, true);
  assert.ok(nep.publishedAt);
  assert.equal(nep.images.filter((i) => i.kind === "COVER").length, 2);
  assert.equal(nep.sourceLabel, "Coolmate");
  assert.ok(nep.searchText.includes("thoi trang"));
});

test("seed không ghi đè chỉnh sửa trong Admin và chỉ điền trường trống", { skip }, async () => {
  const row = await db.template.findUniqueOrThrow({ where: { slug: "lumora" } });
  await db.template.update({ where: { id: row.id }, data: { summary: "Tóm tắt do admin sửa", stageLabel: null, isPublished: false } });
  await db.templateImage.deleteMany({ where: { templateId: row.id, kind: "SCREEN" } });
  await seedTemplatesCatalog(db);
  const after = await db.template.findUniqueOrThrow({ where: { id: row.id }, include: { _count: { select: { images: true } } } });
  assert.equal(after.summary, "Tóm tắt do admin sửa");
  assert.equal(after.isPublished, false, "không tự xuất bản lại");
  assert.equal(after.stageLabel, "Mẫu đang phát triển", "điền lại trường trống");
  assert.equal(after._count.images, 4, "mẫu đã có ảnh thì không thêm ảnh");
  assert.ok(after.searchText.includes("admin sua"));
});

test("seed xoá mẫu ngừng trưng bày (tạo trước ngày ngừng) nhưng giữ yêu cầu báo giá; mẫu tạo lại sau đó được giữ", { skip }, async () => {
  const category = await db.templateCategory.findFirstOrThrow();
  const old = new Date("2026-11-21T00:00:00Z");
  for (const slug of ["kien-truc-noi-that", "phong-kham-nha-khoa"]) {
    await db.template.create({ data: { slug, name: slug, categoryId: category.id, industry: "x", summary: "x", description: "x", pages: [], features: [], isPublished: true, createdAt: old, images: { create: [{ url: "/x.webp", alt: "", kind: "COVER" }] } } });
  }
  await db.template.create({ data: { slug: "ra-mat-ung-dung", name: "Tạo lại", categoryId: category.id, industry: "x", summary: "x", description: "x", pages: [], features: [], createdAt: new Date("2027-01-01T00:00:00Z") } });
  const legacy = await db.template.findUniqueOrThrow({ where: { slug: "kien-truc-noi-that" } });
  const lead = await db.quoteRequest.create({ data: { fullName: "Test", email: "t@test.local", features: [], templateId: legacy.id } });
  await seedTemplatesCatalog(db);
  assert.equal(await db.template.count({ where: { slug: { in: ["kien-truc-noi-that", "phong-kham-nha-khoa"] } } }), 0);
  assert.equal(await db.template.count({ where: { slug: "ra-mat-ung-dung" } }), 1, "mẫu tạo lại sau ngày ngừng được giữ");
  await db.template.delete({ where: { slug: "ra-mat-ung-dung" } });
  const kept = await db.quoteRequest.findUniqueOrThrow({ where: { id: lead.id } });
  assert.equal(kept.templateId, null);
  await db.quoteRequest.delete({ where: { id: lead.id } });
});

test("tìm kiếm không dấu trên searchText khớp nhiều từ", { skip }, async () => {
  const words = normalizeSearch("Chụp ẢNH").split(" ");
  const rows = await db.template.findMany({ where: { AND: words.map((w) => ({ searchText: { contains: w } })) }, select: { slug: true } });
  assert.deepEqual(rows.map((r) => r.slug), ["lumora"]);
});
