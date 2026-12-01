import "server-only";

import { aiConfig } from "../config";
import { AiError } from "../errors";
import { asArr, asNum, asObj, asStr, postJson } from "./http";
import type { Citation, ImageProvider, ImageRequest, ImageResult, ProviderUsage, ResearchRequest, ResearchResult, StopReason, StructuredRequest, StructuredResult, TextProvider } from "./types";

/**
 * OpenAI Responses API (văn bản) và Images API (ảnh), gọi trực tiếp qua fetch.
 * - Structured output: `text.format` = { type: "json_schema", name, schema, strict: true }.
 * - Nghiên cứu: tool `web_search`, trích dẫn từ annotation `url_citation`, danh sách nguồn từ
 *   `include: ["web_search_call.action.sources"]`.
 * - `store: false`: không lưu hội thoại phía OpenAI.
 */
function headers() {
  const cfg = aiConfig.openai;
  if (!cfg.apiKey) throw new AiError("NOT_CONFIGURED", { message: "Chưa cấu hình OPENAI_API_KEY." });
  return { authorization: `Bearer ${cfg.apiKey}`, ...(cfg.organization ? { "openai-organization": cfg.organization } : {}) };
}

function usageOf(raw: unknown, output: Record<string, unknown>[]): ProviderUsage {
  const u = asObj(asObj(raw).usage);
  const cached = asNum(asObj(u.input_tokens_details).cached_tokens);
  return {
    inputTokens: Math.max(0, asNum(u.input_tokens) - cached),
    cachedInputTokens: cached,
    outputTokens: asNum(u.output_tokens),
    webSearches: output.filter((o) => o.type === "web_search_call" && asStr(asObj(o.action).type || "search") === "search").length,
    images: 0,
  };
}

function parseOutput(raw: unknown) {
  const r = asObj(raw);
  const output = asArr(r.output).map(asObj);
  let text = "";
  let refused = false;
  const annotations: { end: number; citation: Citation }[] = [];
  const sources = new Map<string, { url: string; title: string }>();
  for (const item of output) {
    if (item.type === "web_search_call") {
      for (const s of asArr(asObj(item.action).sources).map(asObj)) {
        const url = asStr(s.url);
        if (url) sources.set(url, { url, title: asStr(s.title) });
      }
    }
    if (item.type !== "message") continue;
    for (const part of asArr(item.content).map(asObj)) {
      if (part.type === "refusal") refused = true;
      if (part.type === "output_text") {
        const offset = text.length;
        text += asStr(part.text);
        for (const a of asArr(part.annotations).map(asObj)) {
          if (a.type === "url_citation" && asStr(a.url)) {
            const start = asNum(a.start_index);
            const end = asNum(a.end_index);
            annotations.push({ end: offset + end, citation: { url: asStr(a.url), title: asStr(a.title), citedText: asStr(part.text).slice(start, end).slice(0, 300) } });
          }
        }
      }
    }
  }
  let stop: StopReason = "end";
  if (refused) stop = "refusal";
  else if (asStr(r.status) === "incomplete" && asStr(asObj(r.incomplete_details).reason) === "max_output_tokens") stop = "max_tokens";
  return { output, text, stop, annotations, sources };
}

export const openaiProvider: TextProvider = {
  id: "openai",

  async structured(req: StructuredRequest): Promise<StructuredResult> {
    const input: unknown[] = [{ role: "user", content: req.prompt }];
    if (req.repair) input.push({ role: "assistant", content: req.repair.previous }, { role: "user", content: req.repair.feedback });
    const raw = await postJson(
      "openai",
      `${aiConfig.openai.baseUrl}/responses`,
      headers(),
      {
        model: req.model,
        instructions: req.system,
        input,
        max_output_tokens: req.maxOutputTokens,
        store: false,
        text: { format: { type: "json_schema", name: req.schemaName, schema: req.schema, strict: true } },
      },
      req.signal,
    );
    const p = parseOutput(raw);
    return { text: p.text, stop: p.stop, usage: usageOf(raw, p.output) };
  },

  async research(req: ResearchRequest): Promise<ResearchResult> {
    const raw = await postJson(
      "openai",
      `${aiConfig.openai.baseUrl}/responses`,
      headers(),
      {
        model: req.model,
        instructions: req.system,
        input: [{ role: "user", content: req.prompt }],
        max_output_tokens: req.maxOutputTokens,
        store: false,
        tools: [{ type: "web_search" }],
        max_tool_calls: req.maxSearches,
        include: ["web_search_call.action.sources"],
      },
      req.signal,
    );
    const p = parseOutput(raw);
    // Cắt văn bản thành đoạn tại vị trí kết thúc của từng trích dẫn.
    const segments: ResearchResult["segments"] = [];
    let cursor = 0;
    for (const a of [...p.annotations].sort((x, y) => x.end - y.end)) {
      const end = Math.max(cursor, Math.min(a.end, p.text.length));
      const chunk = p.text.slice(cursor, end);
      if (chunk.trim()) segments.push({ text: chunk, citations: [a.citation] });
      else if (segments.length) segments[segments.length - 1].citations.push(a.citation);
      cursor = end;
    }
    if (p.text.slice(cursor).trim()) segments.push({ text: p.text.slice(cursor), citations: [] });
    const results = [...p.sources.values()];
    for (const a of p.annotations) if (!p.sources.has(a.citation.url)) results.push({ url: a.citation.url, title: a.citation.title });
    return { segments, results, stop: p.stop, usage: usageOf(raw, p.output) };
  },
};

export const openaiImageProvider: ImageProvider = {
  id: "openai",

  async generate(req: ImageRequest): Promise<ImageResult> {
    const raw = await postJson(
      "openai",
      `${aiConfig.openai.baseUrl}/images/generations`,
      headers(),
      { model: req.model, prompt: req.prompt, size: req.size, quality: req.quality, output_format: "webp", output_compression: 92, n: 1, moderation: "auto" },
      req.signal,
    );
    const r = asObj(raw);
    const b64 = asStr(asObj(asArr(r.data)[0]).b64_json);
    if (!b64) throw new AiError("INVALID_OUTPUT", { message: "Nhà cung cấp không trả về ảnh.", detail: "data[0].b64_json trống" });
    const u = asObj(r.usage);
    const textIn = asNum(asObj(u.input_tokens_details).text_tokens) || asNum(u.input_tokens);
    return {
      bytes: Buffer.from(b64, "base64"),
      usage: { inputTokens: textIn, cachedInputTokens: 0, outputTokens: asNum(u.output_tokens), webSearches: 0, images: 1 },
    };
  },
};
