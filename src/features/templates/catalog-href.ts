export type CatalogQuery = { q?: string; category?: string; industry?: string; page?: number };

/** URL của kho mẫu theo bộ lọc; bỏ tham số rỗng và trang 1. */
export function catalogHref({ q, category, industry, page }: CatalogQuery) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category) params.set("category", category);
  if (industry) params.set("industry", industry);
  if (page && page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/templates?${qs}#mau` : "/templates#mau";
}
