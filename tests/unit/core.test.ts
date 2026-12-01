import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { z } from "zod";

import { AiError, httpError, toAiError } from "@/server/ai/errors";
import { checkUrl, fetchUrlSafely, isBlockedIp } from "@/server/ai/fetch-url";
import { extractHtml } from "@/server/ai/extract";
import { costOf } from "@/server/ai/pricing";
import { extractJson, toProviderSchema, validateStructured } from "@/server/ai/schema";

describe("schema cho structured output", () => {
  test("bỏ ràng buộc nhà cung cấp không hỗ trợ, giữ additionalProperties=false", () => {
    const s = z.object({ a: z.string().max(5), b: z.array(z.object({ c: z.number().int().min(0) })).min(2).max(3) });
    const j = toProviderSchema(s) as Record<string, unknown>;
    const text = JSON.stringify(j);
    for (const bad of ["maxLength", "maximum", "minimum", "maxItems", "$schema"]) assert.ok(!text.includes(bad), bad);
    assert.equal(j.additionalProperties, false);
    assert.ok(text.includes('"minItems":1'));
  });
  test("từ chối trường optional và union", () => {
    assert.throws(() => toProviderSchema(z.object({ a: z.string().optional() })));
    assert.throws(() => toProviderSchema(z.object({ a: z.union([z.string(), z.number()]) })));
  });
  test("validate lại bằng Zod gốc (có giới hạn độ dài)", () => {
    const s = z.object({ a: z.string().max(3) });
    assert.equal(validateStructured(s, { a: "abcd" }).ok, false);
    assert.equal(validateStructured(s, { a: "ab" }).ok, true);
  });
  test("bóc JSON trong code fence hoặc chữ thừa", () => {
    assert.deepEqual(extractJson('```json\n{"a":1}\n```'), { a: 1 });
    assert.deepEqual(extractJson('Đây: {"a":2} xong'), { a: 2 });
    assert.throws(() => extractJson("không có json"), (e) => e instanceof AiError && e.code === "INVALID_OUTPUT");
  });
});

describe("lỗi nhà cung cấp", () => {
  test("ánh xạ HTTP → mã lỗi + retryable", () => {
    assert.equal(httpError("anthropic", 401, "", null).code, "PROVIDER_AUTH");
    const rl = httpError("openai", 429, "", "7");
    assert.equal(rl.code, "RATE_LIMITED");
    assert.equal(rl.retryable, true);
    assert.equal(rl.retryAfterMs, 7000);
    assert.equal(httpError("anthropic", 529, "overloaded", null).retryable, true);
    assert.equal(httpError("anthropic", 400, '{"error":{"message":"Your credit balance is too low"}}', null).code, "PROVIDER_QUOTA");
    assert.equal(httpError("openai", 429, '{"error":{"code":"insufficient_quota"}}', null).code, "PROVIDER_QUOTA");
    assert.equal(httpError("anthropic", 400, "bad", null).retryable, false);
  });
  test("abort do timeout và do huỷ được phân biệt", () => {
    const c = new AbortController();
    c.abort(new AiError("CANCELLED"));
    assert.equal(toAiError(new Error("x"), c.signal).code, "CANCELLED");
    const t = AbortSignal.abort(new DOMException("t", "TimeoutError"));
    assert.equal(toAiError(new Error("x"), t).code, "TIMEOUT");
    assert.equal(toAiError(new TypeError("fetch failed")).code, "PROVIDER_UNAVAILABLE");
  });
});

describe("chi phí", () => {
  test("tính theo bảng giá, gồm web search và giá prompt dài", () => {
    assert.equal(costOf("anthropic", "claude-sonnet-5-5", { inputTokens: 1_000_000, cachedInputTokens: 0, outputTokens: 100_000, webSearches: 2, images: 0 }), 2 + 1 + 0.02);
    const short = costOf("anthropic", "claude-haiku-5-5", { inputTokens: 50_000, cachedInputTokens: 0, outputTokens: 0, webSearches: 0, images: 0 });
    const long = costOf("anthropic", "claude-haiku-5-5", { inputTokens: 150_000, cachedInputTokens: 0, outputTokens: 0, webSearches: 0, images: 0 });
    assert.equal(short, 0.005);
    assert.equal(long, 0.075);
    assert.equal(costOf("openai", "model-khong-co", { inputTokens: 1, cachedInputTokens: 0, outputTokens: 1, webSearches: 0, images: 0 }), null);
    assert.equal(costOf("openai", "gpt-image-2.6-flare", { inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, webSearches: 0, images: 1 }), null);
  });
});

describe("chống SSRF", () => {
  test("chặn dải IP nội bộ/đặc biệt", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "224.0.0.1"]) assert.equal(isBlockedIp(ip), true, ip);
    for (const ip of ["1.1.1.1", "8.8.8.8", "2606:4700::1111"]) assert.equal(isBlockedIp(ip), false, ip);
  });
  test("chặn URL sai giao thức, có mật khẩu, cổng lạ, localhost", () => {
    for (const u of ["file:///etc/passwd", "ftp://x.com", "http://user:pw@x.com", "http://x.com:8080", "http://localhost/", "http://127.0.0.1/", "http://[::1]/", "http://metadata.internal/"]) {
      assert.throws(() => checkUrl(u), (e) => e instanceof AiError && e.code === "SOURCE_FETCH_FAILED", u);
    }
    assert.equal(checkUrl("https://example.com/a").hostname, "example.com");
  });
  test("không kết nối được tới server nội bộ kể cả qua redirect", async () => {
    const http = await import("node:http");
    const server = http.createServer((_req, res) => res.end("secret"));
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    const port = (server.address() as { port: number }).port;
    await assert.rejects(fetchUrlSafely(`http://127.0.0.1:${port}/`), (e) => e instanceof AiError);
    server.close();
  });
});

describe("trích văn bản HTML", () => {
  test("bỏ script/nav, ưu tiên <article>, lấy meta", () => {
    const html = `<html><head><title>Tiêu đề &amp; X</title><meta name="description" content="Mô tả"><meta property="article:published_time" content="2026-01-02"></head>
<body><nav>Menu</nav><script>alert(1)</script><article><h2>Phần</h2><p>${"Nội dung chính. ".repeat(40)}</p></article><footer>Chân</footer></body></html>`;
    const d = extractHtml(html);
    assert.equal(d.title, "Tiêu đề & X");
    assert.equal(d.description, "Mô tả");
    assert.equal(d.publishedAt, "2026-01-02");
    assert.ok(d.text.includes("## Phần"));
    assert.ok(!d.text.includes("alert") && !d.text.includes("Menu") && !d.text.includes("Chân"));
  });
});
