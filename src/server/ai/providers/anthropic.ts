import "server-only";

import { aiConfig } from "../config";
import { AiError } from "../errors";
import { asArr, asNum, asObj, asStr, postJson } from "./http";
import { addUsage, emptyUsage, type Citation, type ProviderUsage, type ResearchRequest, type ResearchResult, type StopReason, type StructuredRequest, type StructuredResult, type TextProvider } from "./types";

/**
 * Anthropic Messages API (gọi trực tiếp qua fetch).
 * - Structured output: `output_config.format` = { type: "json_schema", schema }.
 * - Nghiên cứu: server tool `web_search_20250305`; trích dẫn lấy từ `citations` của API.
 *   (Web search luôn bật citations nên không dùng chung với output_config.format — xem research stage.)
 */
function headers() {
  const cfg = aiConfig.anthropic;
  if (!cfg.apiKey) throw new AiError("NOT_CONFIGURED", { message: "Chưa cấu hình ANTHROPIC_API_KEY." });
  return { "x-api-key": cfg.apiKey, "anthropic-version": cfg.version };
}

function usageOf(raw: unknown): ProviderUsage {
  const u = asObj(asObj(raw).usage);
  return {
    inputTokens: asNum(u.input_tokens) + asNum(u.cache_creation_input_tokens),
    cachedInputTokens: asNum(u.cache_read_input_tokens),
    outputTokens: asNum(u.output_tokens),
    webSearches: asNum(asObj(u.server_tool_use).web_search_requests),
    images: 0,
  };
}

function stopOf(raw: unknown): StopReason | "pause_turn" {
  const s = asStr(asObj(raw).stop_reason);
  if (s === "refusal") return "refusal";
  if (s === "max_tokens") return "max_tokens";
  if (s === "pause_turn") return "pause_turn";
  return "end";
}

export const anthropicProvider: TextProvider = {
  id: "anthropic",

  async structured(req: StructuredRequest): Promise<StructuredResult> {
    const messages: unknown[] = [{ role: "user", content: req.prompt }];
    if (req.repair) {
      messages.push({ role: "assistant", content: req.repair.previous }, { role: "user", content: req.repair.feedback });
    }
    const raw = await postJson(
      "anthropic",
      `${aiConfig.anthropic.baseUrl}/v1/messages`,
      headers(),
      {
        model: req.model,
        max_tokens: req.maxOutputTokens,
        system: req.system,
        messages,
        output_config: { format: { type: "json_schema", schema: req.schema } },
      },
      req.signal,
    );
    const text = asArr(asObj(raw).content)
      .map(asObj)
      .filter((b) => b.type === "text")
      .map((b) => asStr(b.text))
      .join("");
    const stop = stopOf(raw);
    return { text, stop: stop === "pause_turn" ? "end" : stop, usage: usageOf(raw) };
  },

  async research(req: ResearchRequest): Promise<ResearchResult> {
    const messages: unknown[] = [{ role: "user", content: req.prompt }];
    const segments: ResearchResult["segments"] = [];
    const results = new Map<string, { url: string; title: string; pageAge?: string }>();
    let usage = emptyUsage();
    let stop: StopReason = "end";

    // pause_turn: API tạm dừng lượt tìm kiếm dài → gửi lại nguyên nội dung assistant để tiếp tục (tối đa 4 lần).
    for (let round = 0; round < 5; round++) {
      const raw = await postJson(
        "anthropic",
        `${aiConfig.anthropic.baseUrl}/v1/messages`,
        headers(),
        {
          model: req.model,
          max_tokens: req.maxOutputTokens,
          system: req.system,
          messages,
          tools: [{ type: "web_search_20250305", name: "web_search", max_uses: req.maxSearches }],
        },
        req.signal,
      );
      usage = addUsage(usage, usageOf(raw));
      const content = asArr(asObj(raw).content).map(asObj);
      for (const block of content) {
        if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
          for (const r of block.content.map(asObj)) {
            const url = asStr(r.url);
            if (url) results.set(url, { url, title: asStr(r.title), pageAge: asStr(r.page_age) || undefined });
          }
        }
        if (block.type === "text") {
          const citations: Citation[] = asArr(block.citations)
            .map(asObj)
            .filter((c) => c.type === "web_search_result_location" && asStr(c.url))
            .map((c) => ({ url: asStr(c.url), title: asStr(c.title), citedText: asStr(c.cited_text) }));
          const text = asStr(block.text);
          if (text) segments.push({ text, citations });
        }
      }
      const s = stopOf(raw);
      if (s !== "pause_turn") {
        stop = s;
        break;
      }
      messages.push({ role: "assistant", content });
    }
    return { segments, results: [...results.values()], stop, usage };
  },
};
