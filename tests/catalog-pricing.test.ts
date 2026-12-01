import assert from "node:assert/strict";
import test from "node:test";
import { calculateCatalogEstimate } from "../src/lib/catalog-pricing";

const template = { id: "tpl-1", name: "Studio kiến trúc", priceFrom: 7_900_000, priceStatus: "PROPOSED" as const };

test("adds database priced features and marks a manual item as unpriced", () => {
  const result = calculateCatalogEstimate({
    template,
    customization: "standard",
    features: [
      { key: "content-page", name: "Trang nội dung", priceType: "FIXED", price: 600_000, priceStatus: "PROPOSED" },
      { key: "payment", name: "Thanh toán", priceType: "QUOTE", price: null, priceStatus: "PROPOSED" },
    ],
  });
  assert.equal(result?.minimum, 8_500_000);
  assert.equal(result?.requiresConsultation, true);
  assert.equal(result?.proposed, true);
  assert.equal(result?.items.length, 2);
});

test("custom website has no fabricated estimate", () => {
  assert.equal(calculateCatalogEstimate({ template: null, customization: "standard", features: [] }), null);
});

test("expanded customization requires a manual quote", () => {
  const result = calculateCatalogEstimate({ template: { ...template, priceStatus: "APPROVED" }, customization: "expanded", features: [] });
  assert.equal(result?.minimum, 7_900_000);
  assert.equal(result?.requiresConsultation, true);
  assert.equal(result?.proposed, false);
});
