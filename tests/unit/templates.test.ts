import assert from "node:assert/strict";
import { test } from "node:test";

import { normalizeSearch, templateSearchText } from "@/lib/search-text";
import { catalogHref } from "@/features/templates/catalog-href";
import { templatePriceLabel } from "@/features/templates/price";
import { demoTarget, groupTemplateImages, parseTemplateParams } from "@/server/content/templates";

test("normalizeSearch bỏ dấu tiếng Việt và gộp khoảng trắng", () => {
  assert.equal(normalizeSearch("  Phòng KHÁM   Nha khoa Đà Nẵng "), "phong kham nha khoa da nang");
  assert.equal(templateSearchText({ name: "Nếp Wear", industry: "Thời trang", summary: "Bán hàng", code: "KD-1", categoryName: "Website bán hàng" }), "nep wear thoi trang website ban hang ban hang kd-1");
});

test("parseTemplateParams chuẩn hoá tham số URL", () => {
  assert.deepEqual(parseTemplateParams({ q: "  nha khoa ", category: "Website-Ban-Hang", page: "3" }), { q: "nha khoa", category: "website-ban-hang", industry: undefined, page: 3 });
  assert.deepEqual(parseTemplateParams({ category: "<script>", page: "-5" }), { q: "", category: undefined, industry: undefined, page: 1 });
  assert.equal(parseTemplateParams({ page: ["2", "9"] }).page, 2);
  assert.equal(parseTemplateParams({ page: "100000" }).page, 500);
});

test("catalogHref bỏ tham số rỗng và trang 1", () => {
  assert.equal(catalogHref({}), "/templates#mau");
  assert.equal(catalogHref({ q: "cà phê", category: "landing-page", page: 1 }), "/templates?q=c%C3%A0+ph%C3%AA&category=landing-page#mau");
  assert.equal(catalogHref({ industry: "Y tế & sức khoẻ", page: 2 }), "/templates?industry=Y+t%E1%BA%BF+%26+s%E1%BB%A9c+kho%E1%BA%BB&page=2#mau");
});

test("groupTemplateImages gom ảnh theo loại/thiết bị và có kích thước mặc định", () => {
  const img = (url: string, kind: "COVER" | "FULL_PAGE" | "SCREEN", device: "DESKTOP" | "MOBILE", label = "") => ({ url, alt: "", label, kind, device, width: null, height: null });
  const g = groupTemplateImages(
    [img("/a.webp", "SCREEN", "DESKTOP", "Danh mục"), img("/m.webp", "COVER", "MOBILE"), img("/f.webp", "FULL_PAGE", "DESKTOP"), img("/s.webp", "SCREEN", "MOBILE")],
    "Mẫu A",
  );
  assert.equal(g.coverDesktop?.url, "/a.webp", "thiếu ảnh đại diện desktop thì dùng ảnh trang đầu tiên");
  assert.equal(g.coverMobile?.url, "/m.webp");
  assert.deepEqual([g.coverMobile?.width, g.coverMobile?.height], [390, 844]);
  assert.deepEqual([g.coverDesktop?.width, g.coverDesktop?.height], [1440, 900]);
  assert.equal(g.fullDesktop?.url, "/f.webp");
  assert.equal(g.fullMobile, null);
  assert.equal(g.coverDesktop?.alt, "Giao diện Mẫu A");
  assert.equal(g.screensMobile.length, 1);
});

test("demoTarget chỉ chấp nhận http(s)", () => {
  assert.equal(demoTarget("/demo/a"), null);
  assert.deepEqual(demoTarget("https://x.vn"), { href: "https://x.vn", external: true });
  assert.equal(demoTarget("//evil.com"), null);
  assert.equal(demoTarget("javascript:alert(1)"), null);
  assert.equal(demoTarget(null), null);
});

test("templatePriceLabel", () => {
  assert.equal(templatePriceLabel(null), "Báo giá riêng");
  assert.match(templatePriceLabel(8_900_000), /^Từ 8\.900\.000/);
});
