import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { Prisma } from "@/generated/prisma/client";
import { normalizeSearch } from "@/lib/search-text";
import { db } from "@/server/db";
import { skipDb } from "./queries";

/**
 * Kho website mẫu — database là nguồn dữ liệu duy nhất.
 * Mọi truy vấn công khai chỉ lấy mẫu đã xuất bản, được cache theo tag "templates" / "template:<slug>";
 * Admin gọi updateTag sau khi ghi nên trang công khai cập nhật ngay, không cần build lại.
 */

export const TEMPLATE_PAGE_SIZE = 12;

const imageSelect = { url: true, alt: true, label: true, kind: true, device: true, width: true, height: true } as const;

const cardSelect = {
  id: true,
  slug: true,
  name: true,
  industry: true,
  summary: true,
  stageLabel: true,
  priceFrom: true,
  priceStatus: true,
  demoUrl: true,
  featured: true,
  category: { select: { slug: true, name: true } },
  images: { where: { kind: "COVER" as const }, orderBy: { sortOrder: "asc" as const }, select: imageSelect },
} satisfies Prisma.TemplateSelect;

type RawImage = { url: string; alt: string; label: string; kind: "COVER" | "FULL_PAGE" | "SCREEN"; device: "DESKTOP" | "MOBILE"; width: number | null; height: number | null };

export type TemplateImageView = { url: string; alt: string; label: string; width: number; height: number };

function toView(image: RawImage, fallbackAlt: string): TemplateImageView {
  const mobile = image.device === "MOBILE";
  return {
    url: image.url,
    alt: image.alt || fallbackAlt,
    label: image.label,
    width: image.width ?? (mobile ? 390 : 1440),
    height: image.height ?? (mobile ? 844 : 900),
  };
}

/** Gom ảnh theo vai trò. Nếu thiếu ảnh đại diện desktop thì dùng ảnh màn hình desktop đầu tiên. */
export function groupTemplateImages(images: RawImage[], name: string) {
  const pick = (kind: RawImage["kind"], device: RawImage["device"]) => images.filter((i) => i.kind === kind && i.device === device);
  const screensDesktop = pick("SCREEN", "DESKTOP").map((i) => toView(i, `Giao diện ${name}`));
  const screensMobile = pick("SCREEN", "MOBILE").map((i) => toView(i, `Giao diện ${name} trên điện thoại`));
  const coverDesktopRaw = pick("COVER", "DESKTOP")[0];
  const coverMobileRaw = pick("COVER", "MOBILE")[0];
  const fullDesktopRaw = pick("FULL_PAGE", "DESKTOP")[0];
  const fullMobileRaw = pick("FULL_PAGE", "MOBILE")[0];
  return {
    coverDesktop: coverDesktopRaw ? toView(coverDesktopRaw, `Trang chủ ${name}`) : (screensDesktop[0] ?? null),
    coverMobile: coverMobileRaw ? toView(coverMobileRaw, `Trang chủ ${name} trên điện thoại`) : (screensMobile[0] ?? null),
    fullDesktop: fullDesktopRaw ? toView(fullDesktopRaw, `Toàn trang ${name}`) : null,
    fullMobile: fullMobileRaw ? toView(fullMobileRaw, `Toàn trang ${name} trên điện thoại`) : null,
    screensDesktop,
    screensMobile,
  };
}

export type TemplateImageGroups = ReturnType<typeof groupTemplateImages>;

function toCard<T extends { name: string; images: RawImage[] }>(row: T) {
  const { images, ...rest } = row;
  const groups = groupTemplateImages(images, row.name);
  return { ...rest, cover: groups.coverDesktop, coverMobile: groups.coverMobile };
}

export type TemplateCardData = ReturnType<typeof toCard<Prisma.TemplateGetPayload<{ select: typeof cardSelect }>>>;

export type TemplateListParams = { q?: string; category?: string; industry?: string; page?: number };

/** Chuẩn hoá tham số từ URL: chỉ chữ/số, giới hạn độ dài, trang ≥ 1. */
export function parseTemplateParams(raw: Record<string, string | string[] | undefined>): Required<Omit<TemplateListParams, "industry" | "category">> & { category?: string; industry?: string } {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
  const q = one(raw.q).slice(0, 80);
  const category = one(raw.category).toLowerCase();
  const industry = one(raw.industry).slice(0, 120);
  const page = Math.max(1, Math.min(500, Number.parseInt(one(raw.page), 10) || 1));
  return { q, page, category: /^[a-z0-9-]{1,80}$/.test(category) ? category : undefined, industry: industry || undefined };
}

function listWhere({ q, category, industry }: TemplateListParams): Prisma.TemplateWhereInput {
  const words = q ? normalizeSearch(q).split(" ").filter(Boolean).slice(0, 6) : [];
  return {
    isPublished: true,
    ...(category ? { category: { slug: category } } : {}),
    ...(industry ? { industry } : {}),
    ...(words.length ? { AND: words.map((w) => ({ searchText: { contains: w } })) } : {}),
  };
}

/** Danh sách có tìm kiếm, lọc và phân trang (server-side). */
export async function getTemplateCatalog(params: TemplateListParams) {
  "use cache";
  cacheTag("templates");
  cacheLife("hours");
  const page = Math.max(1, params.page ?? 1);
  if (skipDb()) return { items: [], total: 0, page, pageCount: 1 };
  const where = listWhere(params);
  const total = await db.template.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / TEMPLATE_PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const rows = await db.template.findMany({
    where,
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    skip: (current - 1) * TEMPLATE_PAGE_SIZE,
    take: TEMPLATE_PAGE_SIZE,
    select: cardSelect,
  });
  return { items: rows.map(toCard), total, page: current, pageCount };
}

/** Bộ lọc: danh mục và ngành đang có mẫu xuất bản, kèm số lượng. */
export async function getTemplateFilters() {
  "use cache";
  cacheTag("templates");
  cacheLife("hours");
  if (skipDb()) return { total: 0, categories: [], industries: [] };
  const [total, categories, industries] = await Promise.all([
    db.template.count({ where: { isPublished: true } }),
    db.templateCategory.findMany({
      where: { templates: { some: { isPublished: true } } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { slug: true, name: true, _count: { select: { templates: { where: { isPublished: true } } } } },
    }),
    db.template.groupBy({ by: ["industry"], where: { isPublished: true }, _count: { _all: true }, orderBy: { industry: "asc" } }),
  ]);
  return {
    total,
    categories: categories.map((c) => ({ slug: c.slug, name: c.name, count: c._count.templates })),
    industries: industries.map((i) => ({ name: i.industry, count: i._count._all })),
  };
}

/** Mẫu nổi bật cho trang chủ; nếu chưa đánh dấu mẫu nào thì lấy theo thứ tự hiển thị. */
export async function getFeaturedTemplates(limit = 6) {
  "use cache";
  cacheTag("templates");
  cacheLife("hours");
  if (skipDb()) return [];
  const rows = await db.template.findMany({
    where: { isPublished: true },
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
    take: limit,
    select: cardSelect,
  });
  return rows.map(toCard);
}

/** Danh sách gọn (bảng giá, form báo giá). */
export async function getTemplatePriceList() {
  "use cache";
  cacheTag("templates");
  cacheLife("hours");
  if (skipDb()) return [];
  return db.template.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, slug: true, name: true, industry: true, priceFrom: true, priceStatus: true, category: { select: { name: true } } },
  });
}

const detailInclude = {
  category: { select: { slug: true, name: true } },
  images: { orderBy: { sortOrder: "asc" as const }, select: imageSelect },
} satisfies Prisma.TemplateInclude;

function toDetail(row: Prisma.TemplateGetPayload<{ include: typeof detailInclude }>) {
  const { images, ...rest } = row;
  return { ...rest, media: groupTemplateImages(images, row.name) };
}

export type TemplateDetail = ReturnType<typeof toDetail>;

export async function getTemplateBySlug(slug: string) {
  "use cache";
  cacheTag("templates", `template:${slug}`);
  cacheLife("hours");
  if (skipDb()) return null;
  const row = await db.template.findFirst({ where: { slug, isPublished: true }, include: detailInclude });
  return row ? toDetail(row) : null;
}

/** Xem trước trong Admin: đọc trực tiếp (không cache), kể cả bản nháp. */
export async function getTemplateForPreview(id: string) {
  const row = await db.template.findUnique({ where: { id }, include: detailInclude });
  return row ? toDetail(row) : null;
}

/** Mẫu liên quan: cùng danh mục trước, sau đó cùng ngành, rồi các mẫu khác. */
export async function getRelatedTemplates(slug: string, categorySlug: string, industry: string, limit = 3) {
  "use cache";
  cacheTag("templates");
  cacheLife("hours");
  if (skipDb()) return [];
  const rows = await db.template.findMany({
    where: { isPublished: true, slug: { not: slug } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: cardSelect,
  });
  const score = (r: (typeof rows)[number]) => (r.category.slug === categorySlug ? 2 : 0) + (r.industry === industry ? 1 : 0);
  return rows
    .map((r, i) => ({ r, i, s: score(r) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, limit)
    .map(({ r }) => toCard(r));
}

export async function getTemplateSlugs() {
  "use cache";
  cacheTag("templates");
  cacheLife("hours");
  if (skipDb()) return [];
  return db.template.findMany({ where: { isPublished: true }, select: { slug: true } });
}

/** Link demo hợp lệ để nhúng: chỉ http(s). */
export function demoTarget(demoUrl: string | null) {
  if (!demoUrl || !/^https?:\/\/[^/]/i.test(demoUrl)) return null;
  return { href: demoUrl, external: true as const };
}
