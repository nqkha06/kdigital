import Link from "next/link";

import type { BlogCategoryView } from "@/server/content/queries";

export function CategoryNav({ categories, active }: { categories: BlogCategoryView[]; active?: string }) {
  const base = "h-9 inline-flex items-center rounded-full border px-4 text-sm font-medium transition-colors";
  const on = "border-heading bg-heading text-background";
  const off = "border-border-strong text-foreground hover:border-heading/40";
  return (
    <nav aria-label="Danh mục bài viết" className="flex flex-wrap gap-2">
      <Link href="/blog" aria-current={!active ? "page" : undefined} className={`${base} ${!active ? on : off}`}>
        Tất cả
      </Link>
      {categories.map((c) => (
        <Link
          key={c.slug}
          href={`/blog/category/${c.slug}`}
          aria-current={active === c.slug ? "page" : undefined}
          className={`${base} ${active === c.slug ? on : off}`}
        >
          {c.name}
        </Link>
      ))}
    </nav>
  );
}
