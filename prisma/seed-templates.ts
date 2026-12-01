/**
 * Đưa kho website mẫu vào database (idempotent, không ghi đè chỉnh sửa trong Admin):
 * - Danh mục: tạo nếu chưa có slug.
 * - Mẫu chưa có (theo slug): tạo đầy đủ, đã xuất bản, kèm ảnh.
 * - Mẫu đã có: chỉ điền các trường đang trống (nhãn, ghi chú xem trước, nguồn ảnh, mã, giá, link demo)
 *   và thêm ảnh khi mẫu chưa có ảnh nào. Không sửa nội dung đã nhập.
 * - Xoá các mẫu đã ngừng trưng bày (RETIRED_TEMPLATES) nếu bản ghi được tạo trước ngày ngừng.
 *   Mẫu tạo lại sau ngày đó với cùng slug không bị đụng tới. Yêu cầu báo giá liên quan được giữ (templateId → null).
 * - Cập nhật lại cột searchText cho mọi mẫu.
 */
import type { PrismaClient } from "../src/generated/prisma/client";
import { templateSearchText } from "../src/lib/search-text";
import { seedTemplateCategories, seedTemplates } from "./seed-data/templates";

/** Mẫu đã ngừng trưng bày (bản demo dựng bằng mã đã bị xoá khỏi dự án) và thời điểm ngừng. */
const RETIRED_TEMPLATES = {
  slugs: ["kien-truc-noi-that", "my-pham-thuan-chay", "phong-kham-nha-khoa", "ra-mat-ung-dung"],
  retiredAt: new Date("2026-12-01T17:00:00Z"),
};

export async function seedTemplatesCatalog(db: PrismaClient) {
  const retired = await db.template.findMany({
    where: { slug: { in: RETIRED_TEMPLATES.slugs }, createdAt: { lt: RETIRED_TEMPLATES.retiredAt } },
    select: { id: true, slug: true },
  });
  if (retired.length) {
    await db.template.deleteMany({ where: { id: { in: retired.map((t) => t.id) } } });
    console.log(`Seed kho mẫu: đã xoá mẫu ngừng trưng bày ${retired.map((t) => t.slug).join(", ")}.`);
  }

  const categoryIds = new Map<string, string>();
  const existingCount = await db.templateCategory.count();
  for (const [index, c] of seedTemplateCategories.entries()) {
    const row = await db.templateCategory.upsert({
      where: { slug: c.slug },
      update: {},
      create: { slug: c.slug, name: c.name, sortOrder: existingCount + index },
      select: { id: true },
    });
    categoryIds.set(c.slug, row.id);
  }

  let created = 0;
  let filled = 0;
  let imagesAdded = 0;
  for (const [index, t] of seedTemplates.entries()) {
    const images = t.images.map((image, sortOrder) => ({ ...image, sortOrder }));
    const existing = await db.template.findUnique({ where: { slug: t.slug }, include: { _count: { select: { images: true } } } });

    if (!existing) {
      await db.template.create({
        data: {
          slug: t.slug,
          code: t.code,
          name: t.name,
          categoryId: categoryIds.get(t.category.slug)!,
          industry: t.industry,
          stageLabel: t.stageLabel,
          summary: t.summary,
          description: t.description,
          pages: t.pages,
          features: t.features,
          customizationScope: t.customizationScope,
          priceFrom: t.priceFrom,
          priceStatus: "PROPOSED",
          deliveryNotes: t.deliveryNotes,
          previewNote: t.previewNote,
          sourceLabel: t.source?.label ?? null,
          sourceUrl: t.source?.url ?? null,
          sourceNote: t.source?.note ?? null,
          demoUrl: t.demoUrl,
          featured: t.featured,
          sortOrder: index,
          isPublished: true,
          publishedAt: new Date(),
          images: { create: images },
        },
      });
      created++;
      continue;
    }

    const patch: Record<string, unknown> = {};
    if (!existing.stageLabel) patch.stageLabel = t.stageLabel;
    if (!existing.previewNote) patch.previewNote = t.previewNote;
    if (t.source && !existing.sourceLabel && !existing.sourceUrl) {
      patch.sourceLabel = t.source.label;
      patch.sourceUrl = t.source.url;
      patch.sourceNote = t.source.note;
    }
    if (!existing.code && t.code && !(await db.template.findUnique({ where: { code: t.code }, select: { id: true } }))) patch.code = t.code;
    if (existing.priceFrom === null && t.priceFrom !== null) patch.priceFrom = t.priceFrom;
    if (!existing.deliveryNotes && t.deliveryNotes) patch.deliveryNotes = t.deliveryNotes;
    if (!existing.demoUrl && t.demoUrl) patch.demoUrl = t.demoUrl;
    if (existing.customizationScope.length === 0) patch.customizationScope = t.customizationScope;
    if (existing.isPublished && !existing.publishedAt) patch.publishedAt = existing.updatedAt;
    if (Object.keys(patch).length) {
      await db.template.update({ where: { id: existing.id }, data: patch });
      filled++;
    }
    if (existing._count.images === 0) {
      await db.templateImage.createMany({ data: images.map((image) => ({ ...image, templateId: existing.id })) });
      imagesAdded += images.length;
    }
  }

  const all = await db.template.findMany({ select: { id: true, name: true, industry: true, summary: true, code: true, searchText: true, category: { select: { name: true } } } });
  for (const row of all) {
    const searchText = templateSearchText({ ...row, categoryName: row.category.name });
    if (searchText !== row.searchText) await db.template.update({ where: { id: row.id }, data: { searchText } });
  }

  console.log(`Seed kho mẫu: ${created} mẫu mới, ${filled} mẫu được bổ sung trường trống, ${imagesAdded} ảnh thêm vào mẫu chưa có ảnh.`);
}
