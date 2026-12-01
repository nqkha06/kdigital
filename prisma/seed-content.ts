import { generateHTML } from "@tiptap/html/server";
import type { JSONContent } from "@tiptap/core";

import type { PrismaClient } from "../src/generated/prisma/client";
import { blogCategories, blogPosts, type BlogBlock } from "../src/content/blog";
import { pricingTiers } from "../src/content/home";
import { serviceDetails } from "../src/content/service-details";
import { services } from "../src/content/services";
import { templates } from "../src/content/templates";
import { trafficPackages } from "../src/content/traffic";
import { editorExtensions } from "../src/lib/tiptap/extensions";

const serviceIconKey: Record<string, string> = {
  "website-design": "layout-template",
  "landing-page": "mouse-pointer-click",
  ecommerce: "shopping-bag",
  "web-development": "code",
  maintenance: "wrench",
};

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function blocksToDoc(blocks: BlogBlock[]): JSONContent {
  const text = (t: string) => [{ type: "text", text: t }];
  return {
    type: "doc",
    content: blocks.map((b) => {
      if (b.type === "p") return { type: "paragraph", content: text(b.text) };
      if (b.type === "h2") return { type: "heading", attrs: { level: 2 }, content: text(b.text) };
      return {
        type: b.type === "ul" ? "bulletList" : "orderedList",
        content: b.items.map((i) => ({ type: "listItem", content: [{ type: "paragraph", content: text(i) }] })),
      };
    }),
  };
}

export async function seedContent(db: PrismaClient) {
  if ((await db.service.count()) === 0) {
    await db.service.createMany({
      data: services.map((s, i) => {
        const d = serviceDetails[s.slug];
        return {
          slug: s.slug,
          name: s.name,
          short: s.short,
          description: s.description,
          deliverables: s.deliverables,
          icon: serviceIconKey[s.slug] ?? "layout-template",
          tone: s.tone,
          headline: d.headline,
          intro: d.intro,
          features: d.features,
          audiences: d.audiences,
          tech: d.tech,
          faqs: d.faqs,
          seoTitle: d.seoTitle,
          seoDescription: d.seoDescription,
          sortOrder: i,
        };
      }),
    });
    console.log(`Seed: ${services.length} dịch vụ.`);
  }

  if ((await db.templateCategory.count()) === 0 && (await db.template.count()) === 0) {
    const names = Array.from(new Set(templates.map((t) => t.category)));
    const cats = new Map<string, string>();
    for (const [i, name] of names.entries()) {
      const c = await db.templateCategory.create({ data: { name, slug: slugify(name), sortOrder: i } });
      cats.set(name, c.id);
    }
    for (const [i, t] of templates.entries()) {
      await db.template.create({
        data: {
          slug: t.slug,
          name: t.name,
          categoryId: cats.get(t.category)!,
          industry: t.industry,
          summary: t.summary,
          description: t.description,
          layout: t.layout,
          accent: t.accent,
          pages: t.pages,
          features: t.features,
          priceFrom: t.priceFrom,
          demoUrl: t.demoUrl,
          featured: t.featured,
          sortOrder: i,
        },
      });
    }
    console.log(`Seed: ${names.length} danh mục mẫu, ${templates.length} website mẫu.`);
  }

  if ((await db.blogCategory.count()) === 0 && (await db.blogPost.count()) === 0) {
    const cats = new Map<string, string>();
    for (const [i, c] of blogCategories.entries()) {
      const row = await db.blogCategory.create({ data: { slug: c.slug, name: c.name, description: c.description, tone: c.tone, sortOrder: i } });
      cats.set(c.slug, row.id);
    }
    for (const p of blogPosts) {
      const doc = blocksToDoc(p.body);
      await db.blogPost.create({
        data: {
          slug: p.slug,
          title: p.title,
          excerpt: p.excerpt,
          categoryId: cats.get(p.category) ?? null,
          content: doc as object,
          contentHtml: generateHTML(doc, editorExtensions),
          readingMinutes: p.readingMinutes,
          status: "PUBLISHED",
          publishedAt: new Date(`${p.publishedAt}T08:00:00+07:00`),
        },
      });
    }
    console.log(`Seed: ${blogCategories.length} danh mục blog, ${blogPosts.length} bài viết.`);
  }

  if ((await db.pricingPackage.count()) === 0) {
    await db.pricingPackage.createMany({
      data: [
        ...pricingTiers.map((t, i) => ({
          key: t.id,
          group: "WEBSITE" as const,
          name: t.name,
          audience: t.audience,
          priceFrom: t.priceFrom,
          features: t.features,
          highlighted: t.highlighted,
          sortOrder: i,
        })),
        ...trafficPackages.map((t, i) => ({
          key: t.id,
          group: "TRAFFIC" as const,
          name: t.name,
          audience: t.volume,
          priceFrom: t.pricePerMonth,
          priceSuffix: "/tháng",
          features: t.features,
          highlighted: t.highlighted,
          sortOrder: i,
        })),
      ],
    });
    console.log("Seed: gói giá website & Traffic.");
  }

  if ((await db.siteSetting.count()) === 0) {
    await db.siteSetting.create({
      data: { key: "contact", value: { email: "lienhe@kdigital.vn", phone: null, zalo: null, address: null, workingHours: null } },
    });
    console.log("Seed: cài đặt liên hệ.");
  }
}
