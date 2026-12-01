"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { catalogHref, type CatalogQuery } from "./catalog-href";

type Filters = {
  total: number;
  categories: { slug: string; name: string; count: number }[];
  industries: { name: string; count: number }[];
};

/**
 * Thanh lọc kho mẫu. Trạng thái nằm trên URL (?q=&category=&industry=&page=) để chia sẻ được và
 * để máy chủ lọc + phân trang. Danh mục là liên kết thật; ô tìm kiếm và ngành điều hướng bằng router.
 */
export function CatalogToolbar({ filters, current }: { filters: Filters; current: CatalogQuery }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [q, setQ] = React.useState(current.q ?? "");
  const [lastQ, setLastQ] = React.useState(current.q ?? "");
  if ((current.q ?? "") !== lastQ) {
    setLastQ(current.q ?? "");
    setQ(current.q ?? "");
  }

  const go = (next: CatalogQuery) => startTransition(() => router.push(catalogHref({ ...current, ...next, page: 1 }), { scroll: false }));

  React.useEffect(() => {
    if (q.trim() === (current.q ?? "")) return;
    const t = window.setTimeout(() => startTransition(() => router.replace(catalogHref({ ...current, q: q.trim() || undefined, page: 1 }), { scroll: false })), 400);
    return () => window.clearTimeout(t);
  }, [q, current, router]);

  return (
    <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
      <nav aria-label="Danh mục website mẫu" className="-mx-5 min-w-0 overflow-x-auto px-5 sm:mx-0 sm:overflow-visible sm:px-0 xl:flex-1">
        <ul className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
          <li>
            <Chip href={catalogHref({ q: current.q, industry: current.industry })} active={!current.category} count={filters.total}>
              Tất cả
            </Chip>
          </li>
          {filters.categories.map((c) => (
            <li key={c.slug}>
              <Chip href={catalogHref({ q: current.q, industry: current.industry, category: c.slug })} active={current.category === c.slug} count={c.count}>
                {c.name}
              </Chip>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
        {filters.industries.length > 1 && (
          <div className="sm:w-56">
            <label htmlFor="template-industry" className="sr-only">Lọc theo ngành</label>
            <select
              id="template-industry"
              value={current.industry ?? ""}
              onChange={(e) => go({ industry: e.target.value || undefined })}
              className="h-11 w-full appearance-none rounded-md border border-border-strong bg-surface bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%235f6b80%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pl-3.5 pr-10 text-[0.9375rem] text-heading hover:border-heading/30 focus-visible:border-primary"
            >
              <option value="">Mọi ngành</option>
              {filters.industries.map((i) => (
                <option key={i.name} value={i.name}>
                  {i.name} ({i.count})
                </option>
              ))}
            </select>
          </div>
        )}
        <form
          role="search"
          className="relative sm:w-72"
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: q.trim() || undefined });
          }}
        >
          <label htmlFor="template-search" className="sr-only">Tìm website mẫu</label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            id="template-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm theo tên, ngành…"
            autoComplete="off"
            className="h-11 w-full rounded-md border border-border-strong bg-surface pl-10 pr-10 text-[0.9375rem] text-heading placeholder:text-muted-foreground/80 hover:border-heading/30 focus-visible:border-primary [&::-webkit-search-cancel-button]:hidden"
          />
          <span className="absolute right-2 top-1/2 -translate-y-1/2">
            {pending ? (
              <Loader2 className="m-1.5 size-4 animate-spin text-muted-foreground" aria-label="Đang tải" />
            ) : q ? (
              <button type="button" onClick={() => { setQ(""); go({ q: undefined }); }} aria-label="Xoá từ khoá" className="inline-flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-surface-2 hover:text-heading">
                <X className="size-4" aria-hidden />
              </button>
            ) : null}
          </span>
        </form>
      </div>
    </div>
  );
}

function Chip({ href, active, count, children }: { href: string; active: boolean; count: number; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
        active ? "border-heading bg-heading text-background" : "border-border-strong bg-surface text-heading hover:border-heading/40",
      )}
    >
      {children}
      <span className={cn("tabular-nums", active ? "text-background/65" : "text-muted-foreground")}>{count}</span>
    </Link>
  );
}
