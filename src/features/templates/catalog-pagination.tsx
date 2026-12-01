import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { catalogHref, type CatalogQuery } from "./catalog-href";

/** Phân trang kho mẫu bằng liên kết thật (SEO + chia sẻ được). */
export function CatalogPagination({ query, page, pageCount }: { query: CatalogQuery; page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1).filter((p) => p === 1 || p === pageCount || Math.abs(p - page) <= 1);
  const item = "inline-flex h-10 min-w-10 items-center justify-center rounded-md border px-3 text-sm font-medium tabular-nums";
  return (
    <nav aria-label="Phân trang website mẫu" className="mt-14 flex items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={catalogHref({ ...query, page: page - 1 })} rel="prev" className={cn(item, "border-border-strong text-heading hover:border-heading/40")} aria-label="Trang trước">
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className={cn(item, "border-border text-muted-foreground/50")} aria-hidden><ChevronLeft className="size-4" /></span>
      )}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - pages[i - 1] > 1 && <span className="px-1 text-muted-foreground" aria-hidden>…</span>}
          <Link
            href={catalogHref({ ...query, page: p })}
            aria-current={p === page ? "page" : undefined}
            className={cn(item, p === page ? "border-heading bg-heading text-background" : "border-border-strong text-heading hover:border-heading/40")}
          >
            {p}
          </Link>
        </span>
      ))}
      {page < pageCount ? (
        <Link href={catalogHref({ ...query, page: page + 1 })} rel="next" className={cn(item, "border-border-strong text-heading hover:border-heading/40")} aria-label="Trang sau">
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className={cn(item, "border-border text-muted-foreground/50")} aria-hidden><ChevronRight className="size-4" /></span>
      )}
    </nav>
  );
}
