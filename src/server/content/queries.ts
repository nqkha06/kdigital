import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { PricingGroup } from "@/generated/prisma/enums";
import { db } from "@/server/db";

/**
 * Truy vấn nội dung công khai. Mọi hàm đều "use cache" + cacheTag;
 * Server Action trong Admin gọi revalidateContent(tag) sau khi ghi để trang cập nhật ngay.
 */
export const CONTENT_TAGS = ["services", "templates", "projects", "blog", "pricing", "faq", "settings"] as const;

/**
 * Build Docker không có kết nối database: đặt KD_BUILD_SKIP_DB=1 (chỉ ở bước build).
 * Khi đó truy vấn trả dữ liệu rỗng; container gọi /api/internal/revalidate lúc khởi động để nạp dữ liệu thật.
 */
export function skipDb() {
  return process.env.KD_BUILD_SKIP_DB === "1";
}
export type ContentTag = (typeof CONTENT_TAGS)[number];

export interface TitleBody {
  title: string;
  body: string;
}
export interface Faq {
  q: string;
  a: string;
}

/* ------------------------------------------------------------- Dịch vụ */

const serviceSelect = {
  id: true,
  slug: true,
  name: true,
  short: true,
  description: true,
  deliverables: true,
  icon: true,
  tone: true,
} as const;

export async function getServices() {
  "use cache";
  cacheTag("services");
  cacheLife("hours");
  if (skipDb()) return [];
  return db.service.findMany({ where: { isPublished: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: serviceSelect });
}

export type ServiceCard = Awaited<ReturnType<typeof getServices>>[number];

export async function getServiceBySlug(slug: string) {
  "use cache";
  cacheTag("services", `service:${slug}`);
  cacheLife("hours");
  if (skipDb()) return null;
  const s = await db.service.findFirst({ where: { slug, isPublished: true } });
  if (!s) return null;
  return {
    ...s,
    features: (s.features ?? []) as unknown as TitleBody[],
    audiences: (s.audiences ?? []) as unknown as TitleBody[],
    faqs: (s.faqs ?? []) as unknown as Faq[],
  };
}

/* ---------------------------------------------------------- Website mẫu */

const templateSelect = {
  id: true,
  slug: true,
  name: true,
  industry: true,
  summary: true,
  layout: true,
  accent: true,
  priceFrom: true,
  priceStatus: true,
  code: true,
  demoUrl: true,
  featured: true,
  category: { select: { slug: true, name: true } },
  images: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { url: true, alt: true } },
} as const;

export async function getTemplates() {
  "use cache";
  cacheTag("templates");
  cacheLife("hours");
  if (skipDb()) return [];
  return db.template.findMany({ where: { isPublished: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: templateSelect });
}

export type TemplateCard = Awaited<ReturnType<typeof getTemplates>>[number];

export async function getOptionalFeatures() {
  "use cache";
  cacheTag("pricing");
  cacheLife("hours");
  if (skipDb()) return [];
  return db.optionalFeature.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { key: true, name: true, description: true, priceType: true, price: true, priceStatus: true } });
}

export async function getTemplateCategoriesInUse() {
  "use cache";
  cacheTag("templates");
  cacheLife("hours");
  if (skipDb()) return [];
  return db.templateCategory.findMany({
    where: { templates: { some: { isPublished: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { slug: true, name: true },
  });
}

export async function getTemplateBySlug(slug: string) {
  "use cache";
  cacheTag("templates", `template:${slug}`);
  cacheLife("hours");
  if (skipDb()) return null;
  return db.template.findFirst({
    where: { slug, isPublished: true },
    include: { category: { select: { slug: true, name: true } }, images: { orderBy: { sortOrder: "asc" } } },
  });
}

/* --------------------------------------------------------------- Dự án */

export async function getProjects() {
  "use cache";
  cacheTag("projects");
  cacheLife("hours");
  if (skipDb()) return [];
  return db.project.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { year: "desc" }],
    select: { id: true, slug: true, name: true, client: true, summary: true, services: true, coverUrl: true, year: true },
  });
}

export async function getProjectBySlug(slug: string) {
  "use cache";
  cacheTag("projects", `project:${slug}`);
  cacheLife("hours");
  if (skipDb()) return null;
  return db.project.findFirst({ where: { slug, isPublished: true }, include: { images: { orderBy: { sortOrder: "asc" } } } });
}

/* ----------------------------------------------------------------- Blog */

export async function getBlogCategories() {
  "use cache";
  cacheTag("blog");
  cacheLife("hours");
  if (skipDb()) return [];
  return db.blogCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, slug: true, name: true, description: true, tone: true } });
}

export type BlogCategoryView = Awaited<ReturnType<typeof getBlogCategories>>[number];

const postCardSelect = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  publishedAt: true,
  readingMinutes: true,
  category: { select: { slug: true, name: true, tone: true } },
} as const;

export async function getPosts(categorySlug?: string) {
  "use cache";
  cacheTag("blog");
  cacheLife("hours");
  if (skipDb()) return [];
  return db.blogPost.findMany({
    where: { status: "PUBLISHED", publishedAt: { not: null }, ...(categorySlug ? { category: { slug: categorySlug } } : {}) },
    orderBy: { publishedAt: "desc" },
    take: 60,
    select: postCardSelect,
  });
}

export type PostCardView = Awaited<ReturnType<typeof getPosts>>[number];

export async function getPostBySlug(slug: string) {
  "use cache";
  cacheTag("blog", `post:${slug}`);
  cacheLife("hours");
  if (skipDb()) return null;
  return db.blogPost.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: { category: { select: { id: true, slug: true, name: true, tone: true } }, author: { select: { name: true } } },
  });
}

export async function getRelatedPosts(postId: string, categoryId: string | null) {
  "use cache";
  cacheTag("blog");
  cacheLife("hours");
  if (skipDb()) return [];
  const sameCategory = categoryId
    ? await db.blogPost.findMany({
        where: { status: "PUBLISHED", categoryId, id: { not: postId } },
        orderBy: { publishedAt: "desc" },
        take: 3,
        select: postCardSelect,
      })
    : [];
  if (sameCategory.length >= 3) return sameCategory;
  const others = await db.blogPost.findMany({
    where: { status: "PUBLISHED", id: { notIn: [postId, ...sameCategory.map((p) => p.id)] } },
    orderBy: { publishedAt: "desc" },
    take: 3 - sameCategory.length,
    select: postCardSelect,
  });
  return [...sameCategory, ...others];
}

/* ------------------------------------------------------------- Gói giá */

export async function getPricingPackages(group: PricingGroup) {
  "use cache";
  cacheTag("pricing");
  cacheLife("hours");
  if (skipDb()) return [];
  return db.pricingPackage.findMany({
    where: { group, isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, key: true, name: true, audience: true, priceFrom: true, priceSuffix: true, features: true, highlighted: true },
  });
}

export type PricingPackageView = Awaited<ReturnType<typeof getPricingPackages>>[number];

export async function getHomepageFaqs() {
  "use cache";
  cacheTag("faq");
  cacheLife("hours");
  if (skipDb()) return [];
  return db.faqEntry.findMany({ where: { isPublished: true }, orderBy: [{ sortOrder: "asc" }, { question: "asc" }], select: { id: true, question: true, answer: true } });
}

/* ------------------------------------------------------------- Sitemap */

export async function getSitemapData() {
  "use cache";
  cacheTag("services", "templates", "projects", "blog");
  cacheLife("hours");
  if (skipDb()) return { services: [], templates: [], projects: [], posts: [], categories: [] };
  const [services, templates, projects, posts, categories] = await Promise.all([
    db.service.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
    db.template.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
    db.project.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
    db.blogPost.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    db.blogCategory.findMany({ select: { slug: true, updatedAt: true } }),
  ]);
  return { services, templates, projects, posts, categories };
}
