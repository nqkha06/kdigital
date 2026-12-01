import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { upcomingTemplates } from "@/content/upcoming-templates";
import { routableTools } from "@/features/pdf-tools/catalog";
import { getSitemapData } from "@/server/content/queries";

const staticPaths: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/services", priority: 0.9, changeFrequency: "monthly" },
  { path: "/templates", priority: 0.8, changeFrequency: "weekly" },
  { path: "/projects", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pricing", priority: 0.8, changeFrequency: "monthly" },
  { path: "/quote", priority: 0.8, changeFrequency: "yearly" },
  { path: "/contact", priority: 0.6, changeFrequency: "yearly" },
  { path: "/blog", priority: 0.7, changeFrequency: "weekly" },
  { path: "/tools", priority: 0.5, changeFrequency: "monthly" },
  { path: "/tools/qr-code", priority: 0.5, changeFrequency: "yearly" },
  { path: "/tools/seo-preview", priority: 0.5, changeFrequency: "yearly" },
  { path: "/traffic", priority: 0.6, changeFrequency: "monthly" },
  { path: "/traffic/how-it-works", priority: 0.4, changeFrequency: "yearly" },
  { path: "/traffic/pricing", priority: 0.5, changeFrequency: "monthly" },
  { path: "/traffic/faq", priority: 0.4, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await getSitemapData();
  const url = (path: string) => new URL(path, siteConfig.url).toString();

  return [
    ...staticPaths.map((p) => ({ url: url(p.path), changeFrequency: p.changeFrequency, priority: p.priority })),
    ...routableTools.map((t) => ({ url: url(`/tools/${t.slug}`), changeFrequency: "yearly" as const, priority: 0.5 })),
    ...upcomingTemplates.map((template) => ({ url: url(`/templates/${template.slug}`), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...data.services.map((s) => ({ url: url(`/services/${s.slug}`), lastModified: s.updatedAt, priority: 0.8 })),
    ...data.templates.map((t) => ({ url: url(`/templates/${t.slug}`), lastModified: t.updatedAt, priority: 0.6 })),
    ...data.projects.map((p) => ({ url: url(`/projects/${p.slug}`), lastModified: p.updatedAt, priority: 0.6 })),
    ...data.posts.map((p) => ({ url: url(`/blog/${p.slug}`), lastModified: p.updatedAt, priority: 0.6 })),
    ...data.categories.map((c) => ({ url: url(`/blog/category/${c.slug}`), lastModified: c.updatedAt, priority: 0.4 })),
  ];
}
