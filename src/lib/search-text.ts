/** Chuẩn hoá chuỗi để tìm kiếm không dấu: chữ thường, bỏ dấu tiếng Việt, gộp khoảng trắng. */
export function normalizeSearch(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
}

/** Nội dung cột Template.searchText. */
export function templateSearchText(t: { name: string; industry: string; summary: string; code?: string | null; categoryName?: string | null }) {
  return normalizeSearch([t.name, t.industry, t.categoryName ?? "", t.summary, t.code ?? ""].join(" "));
}
