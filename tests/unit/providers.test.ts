import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";

import { AiError } from "@/server/ai/errors";
import { anthropicProvider } from "@/server/ai/providers/anthropic";
import { openaiImageProvider, openaiProvider } from "@/server/ai/providers/openai";

/**
 * Adapter được kiểm tra bằng response mẫu theo đúng định dạng trong tài liệu API (11/2026),
 * với fetch giả. Chưa thay thế được kiểm thử với API thật (cần khoá thật — xem DEPLOY.md).
 */
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

function mockFetch(responses: { status?: number; body: unknown; headers?: Record<string, string> }[]) {
  const seen: { url: string; init: RequestInit }[] = [];
  let i = 0;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    seen.push({ url, init });
    const r = responses[Math.min(i++, responses.length - 1)];
    return new Response(typeof r.body === "string" ? r.body : JSON.stringify(r.body), { status: r.status ?? 200, headers: r.headers });
  }) as typeof fetch;
  return seen;
}

const base = { model: "m", system: "s", prompt: "p", schema: { type: "object" }, schemaName: "x", maxOutputTokens: 100, signal: new AbortController().signal };

describe("Anthropic", () => {
  test("structured: gửi output_config.format, đọc text, bỏ qua thinking, tính usage", async () => {
    const seen = mockFetch([
      {
        body: {
          content: [{ type: "thinking", thinking: "..." }, { type: "text", text: '{"a":1}' }],
          stop_reason: "end_turn",
          usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 3 },
        },
      },
    ]);
    const r = await anthropicProvider.structured(base);
    assert.equal(r.text, '{"a":1}');
    assert.equal(r.stop, "end");
    assert.deepEqual(r.usage, { inputTokens: 10, cachedInputTokens: 3, outputTokens: 5, webSearches: 0, images: 0 });
    const body = JSON.parse(String(seen[0].init.body));
    assert.equal(body.output_config.format.type, "json_schema");
    assert.equal((seen[0].init.headers as Record<string, string>)["x-api-key"], "test-anthropic-key");
    assert.ok(seen[0].url.endsWith("/v1/messages"));
  });

  test("refusal và max_tokens", async () => {
    mockFetch([{ body: { content: [], stop_reason: "refusal", usage: {} } }]);
    assert.equal((await anthropicProvider.structured(base)).stop, "refusal");
    mockFetch([{ body: { content: [{ type: "text", text: '{"a"' }], stop_reason: "max_tokens", usage: {} } }]);
    assert.equal((await anthropicProvider.structured(base)).stop, "max_tokens");
  });

  test("research: xử lý pause_turn, gom citation và kết quả tìm kiếm", async () => {
    const seen = mockFetch([
      {
        body: {
          content: [
            { type: "server_tool_use", id: "t1", name: "web_search", input: { query: "q" } },
            { type: "web_search_tool_result", tool_use_id: "t1", content: [{ type: "web_search_result", url: "https://a.vn/x", title: "A", encrypted_content: "e", page_age: "2026" }] },
          ],
          stop_reason: "pause_turn",
          usage: { input_tokens: 100, output_tokens: 10, server_tool_use: { web_search_requests: 1 } },
        },
      },
      {
        body: {
          content: [{ type: "text", text: "Sự thật X", citations: [{ type: "web_search_result_location", url: "https://a.vn/x", title: "A", encrypted_index: "i", cited_text: "trích" }] }],
          stop_reason: "end_turn",
          usage: { input_tokens: 200, output_tokens: 20, server_tool_use: { web_search_requests: 1 } },
        },
      },
    ]);
    const r = await anthropicProvider.research({ model: "m", system: "s", prompt: "p", maxSearches: 3, maxOutputTokens: 100, signal: new AbortController().signal });
    assert.equal(seen.length, 2);
    // Lượt 2 gửi lại nguyên nội dung assistant của lượt 1.
    assert.equal(JSON.parse(String(seen[1].init.body)).messages[1].role, "assistant");
    assert.equal(r.usage.webSearches, 2);
    assert.deepEqual(r.segments[0].citations[0], { url: "https://a.vn/x", title: "A", citedText: "trích" });
    assert.equal(r.results[0].pageAge, "2026");
  });

  test("lỗi HTTP thành AiError", async () => {
    mockFetch([{ status: 429, body: { type: "error" }, headers: { "retry-after": "3" } }]);
    await assert.rejects(anthropicProvider.structured(base), (e) => e instanceof AiError && e.code === "RATE_LIMITED" && e.retryAfterMs === 3000);
    mockFetch([{ status: 200, body: "<html>proxy</html>" }]);
    await assert.rejects(anthropicProvider.structured(base), (e) => e instanceof AiError && e.code === "PROVIDER_UNAVAILABLE");
  });
});

describe("OpenAI", () => {
  test("structured: text.format strict, refusal, incomplete, cached tokens", async () => {
    const seen = mockFetch([
      {
        body: {
          status: "completed",
          output: [{ type: "message", content: [{ type: "output_text", text: '{"a":1}', annotations: [] }] }],
          usage: { input_tokens: 50, input_tokens_details: { cached_tokens: 20 }, output_tokens: 7 },
        },
      },
    ]);
    const r = await openaiProvider.structured(base);
    assert.equal(r.text, '{"a":1}');
    assert.deepEqual([r.usage.inputTokens, r.usage.cachedInputTokens, r.usage.outputTokens], [30, 20, 7]);
    const body = JSON.parse(String(seen[0].init.body));
    assert.deepEqual([body.text.format.type, body.text.format.strict, body.store], ["json_schema", true, false]);

    mockFetch([{ body: { status: "completed", output: [{ type: "message", content: [{ type: "refusal", refusal: "no" }] }], usage: {} } }]);
    assert.equal((await openaiProvider.structured(base)).stop, "refusal");
    mockFetch([{ body: { status: "incomplete", incomplete_details: { reason: "max_output_tokens" }, output: [], usage: {} } }]);
    assert.equal((await openaiProvider.structured(base)).stop, "max_tokens");
  });

  test("research: cắt đoạn theo annotation url_citation, đếm lượt tìm", async () => {
    const text = "Câu một có nguồn. Câu hai không.";
    mockFetch([
      {
        body: {
          status: "completed",
          output: [
            { type: "web_search_call", action: { type: "search", query: "q", sources: [{ url: "https://b.vn", title: "B" }] } },
            { type: "message", content: [{ type: "output_text", text, annotations: [{ type: "url_citation", start_index: 0, end_index: 17, url: "https://b.vn", title: "B" }] }] },
          ],
          usage: { input_tokens: 10, output_tokens: 10 },
        },
      },
    ]);
    const r = await openaiProvider.research({ model: "m", system: "s", prompt: "p", maxSearches: 2, maxOutputTokens: 100, signal: new AbortController().signal });
    assert.equal(r.usage.webSearches, 1);
    assert.equal(r.segments[0].text, "Câu một có nguồn.");
    assert.equal(r.segments[0].citations[0].url, "https://b.vn");
    assert.equal(r.segments[1].citations.length, 0);
  });

  test("ảnh: giải mã b64_json, lỗi khi thiếu ảnh", async () => {
    const seen = mockFetch([{ body: { data: [{ b64_json: Buffer.from("img").toString("base64") }], usage: { input_tokens: 30, input_tokens_details: { text_tokens: 30 }, output_tokens: 1000 } } }]);
    const r = await openaiImageProvider.generate({ model: "gpt-image-2.6-flare", prompt: "p", size: "1536x1024", quality: "medium", signal: new AbortController().signal });
    assert.equal(r.bytes.toString(), "img");
    assert.equal(r.usage.images, 1);
    assert.ok(seen[0].url.endsWith("/images/generations"));
    mockFetch([{ body: { data: [] } }]);
    await assert.rejects(openaiImageProvider.generate({ model: "m", prompt: "p", size: "1024x1024", quality: "low", signal: new AbortController().signal }), (e) => e instanceof AiError && e.code === "INVALID_OUTPUT");
  });
});
