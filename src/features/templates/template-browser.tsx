"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, SearchX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { upcomingTemplates } from "@/content/upcoming-templates";
import type { TemplateCard as TemplateCardData } from "@/server/content/queries";
import { cn } from "@/lib/utils";
import { TemplateCard } from "./template-card";

/** Danh sách mẫu có tìm kiếm & lọc theo danh mục (lọc phía client vì số lượng nhỏ). */
export function TemplateBrowser({ templates, categories }: { templates: TemplateCardData[]; categories: { slug: string; name: string }[] }) {
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState<string | null>(null);

  const normalized = normalize(query);
  const allCategories = [...new Map([...upcomingTemplates.map((item) => item.category), ...categories].map((item) => [item.slug, item])).values()];
  const visibleUpcoming = upcomingTemplates.filter((item) =>
    (!category || category === item.category.slug)
    && (!normalized || normalize(`${item.name} ${item.industry} ${item.category.name} ${item.summary}`).includes(normalized)));
  const results = templates.filter((t) => {
    if (category && t.category.slug !== category) return false;
    if (!normalized) return true;
    return normalize(`${t.name} ${t.industry} ${t.category.name} ${t.summary}`).includes(normalized);
  });

  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label="Lọc theo danh mục" className="flex flex-wrap gap-2">
          <FilterChip active={category === null} onClick={() => setCategory(null)}>
            Tất cả
          </FilterChip>
          {allCategories.map((c) => (
            <FilterChip key={c.slug} active={category === c.slug} onClick={() => setCategory(c.slug)}>
              {c.name}
            </FilterChip>
          ))}
        </div>
        <div className="relative md:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="template-search" className="sr-only">
            Tìm website mẫu
          </label>
          <Input
            id="template-search"
            type="search"
            placeholder="Tìm theo ngành, tên mẫu…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
        {results.length + visibleUpcoming.length} mẫu
      </p>

      {results.length > 0 || visibleUpcoming.length > 0 ? (
        <ul className="mt-6 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {visibleUpcoming.map((item) => (
            <li key={item.slug}>
              <article className="group">
                <Link href={`/templates/${item.slug}`} className="block">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-surface-2 transition-colors group-hover:border-border-strong">
                    <Image src={item.screenshots.homeDesktop} alt={`Ảnh chụp trang chủ mẫu ${item.name}`} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover object-top" />
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Badge className="bg-surface text-muted-foreground">{item.category.name}</Badge>
                    <Badge variant="outline">{item.status}</Badge>
                  </div>
                  <h2 className="mt-3 font-semibold text-heading group-hover:text-primary">{item.name}</h2>
                </Link>
                <p className="mt-1 text-sm text-muted-foreground">{item.industry}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.summary}</p>
                <Link href={`/templates/${item.slug}`} className="mt-5 inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover">Xem ảnh và chi tiết</Link>
              </article>
            </li>
          ))}
          {results.map((t) => (
            <li key={t.slug}>
              <TemplateCard template={t} headingLevel="h2" showPrice />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 flex flex-col items-start gap-4 rounded-xl border border-dashed border-border-strong p-10">
          <SearchX className="size-7 text-muted-foreground" aria-hidden />
          <div>
            <p className="font-semibold text-heading">Không có mẫu phù hợp</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Thử từ khoá khác, hoặc mô tả ngành nghề của bạn — chúng tôi sẽ thiết kế giao diện riêng.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setCategory(null);
              }}
            >
              Xoá bộ lọc
            </Button>
            <Button asChild>
              <Link href="/quote">Yêu cầu thiết kế riêng</Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterChip({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-9 rounded-full border px-4 text-sm font-medium transition-colors",
        active ? "border-heading bg-heading text-background" : "border-border-strong text-foreground hover:border-heading/40",
      )}
    >
      {children}
    </button>
  );
}

/** Bỏ dấu tiếng Việt để tìm kiếm không phân biệt dấu. */
function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .trim();
}
