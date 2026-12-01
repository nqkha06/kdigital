import assert from "node:assert/strict";
import test from "node:test";
import { quoteSchema } from "../src/features/leads/schemas";

const valid = { fullName: "Nguyễn Minh", email: "minh@example.com", templateSlug: "kien-truc-noi-that", customization: "standard", features: ["content-page"], message: "", startedAt: Date.now(), website: "" };

test("ignores a forged price sent by the browser", () => {
  const result = quoteSchema.parse({ ...valid, price: 1, estimatedPrice: 1 });
  assert.equal("price" in result, false);
  assert.equal("estimatedPrice" in result, false);
});

test("requires a description for a custom website", () => {
  const result = quoteSchema.safeParse({ ...valid, templateSlug: "" });
  assert.equal(result.success, false);
});

test("rejects repeated feature keys", () => {
  const result = quoteSchema.safeParse({ ...valid, features: ["content-page", "content-page"] });
  assert.equal(result.success, false);
});
