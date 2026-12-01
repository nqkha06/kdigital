/** Đọc & chuẩn hoá tham số danh sách (tìm kiếm, sắp xếp, phân trang) từ searchParams. */
export const PAGE_SIZE = 20;

type Raw = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseListParams<S extends string>(raw: Raw, sorts: readonly S[], defaultSort: S) {
  const q = one(raw.q)?.trim().slice(0, 100) || undefined;
  const sortRaw = one(raw.sort) as S | undefined;
  const sort: S = sortRaw && sorts.includes(sortRaw) ? sortRaw : defaultSort;
  const dir: "asc" | "desc" = one(raw.dir) === "asc" ? "asc" : "desc";
  const pageNum = Number.parseInt(one(raw.page) ?? "1", 10);
  const page = Number.isFinite(pageNum) && pageNum > 0 ? Math.min(pageNum, 10_000) : 1;
  return { q, sort, dir, page, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE };
}

export function pickEnum<T extends string>(value: string | string[] | undefined, allowed: readonly T[]): T | undefined {
  const v = one(value);
  return v && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;
}
