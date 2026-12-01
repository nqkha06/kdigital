import { AiError } from "@/server/ai/errors";
import { __setTestProviders } from "@/server/ai/providers";
import type { ImageProvider, ResearchResult, StructuredRequest, StructuredResult, TextProvider } from "@/server/ai/providers/types";

/**
 * Nhà cung cấp giả: trả lời theo kịch bản cho từng schemaName (hàm hoặc giá trị),
 * có thể ném AiError để mô phỏng lỗi. Ghi lại mọi request để kiểm tra prompt.
 */
type Reply = unknown | ((req: StructuredRequest, call: number) => unknown);
export interface FakeScript {
  structured?: Record<string, Reply | Reply[]>;
  research?: ResearchResult | (() => ResearchResult);
}

export const calls: { kind: "structured" | "research" | "image"; req: unknown }[] = [];
const counters = new Map<string, number>();

const usage = { inputTokens: 1000, cachedInputTokens: 0, outputTokens: 500, webSearches: 0, images: 0 };

export function installFake(script: FakeScript, image?: Partial<ImageProvider> & { bytes?: Buffer; fail?: AiError }) {
  calls.length = 0;
  counters.clear();
  const text: TextProvider = {
    id: "anthropic",
    async structured(req): Promise<StructuredResult> {
      calls.push({ kind: "structured", req });
      if (req.signal.aborted) throw req.signal.reason;
      const n = counters.get(req.schemaName) ?? 0;
      counters.set(req.schemaName, n + 1);
      const entry = script.structured?.[req.schemaName];
      if (entry === undefined) throw new Error(`Fake: thiếu kịch bản cho ${req.schemaName}`);
      const pick = Array.isArray(entry) ? entry[Math.min(n, entry.length - 1)] : entry;
      const value = typeof pick === "function" ? await (pick as (r: StructuredRequest, c: number) => unknown)(req, n) : pick;
      if (value instanceof AiError) throw value;
      if (value && typeof value === "object" && "__stop" in (value as object)) {
        const v = value as { __stop: StructuredResult["stop"]; text?: string };
        return { text: v.text ?? "", stop: v.__stop, usage };
      }
      return { text: typeof value === "string" ? value : JSON.stringify(value), stop: "end", usage };
    },
    async research(req) {
      calls.push({ kind: "research", req });
      const r = typeof script.research === "function" ? script.research() : script.research;
      if (!r) throw new AiError("BAD_REQUEST", { message: "web search disabled" });
      return r;
    },
  };
  const img: ImageProvider = {
    id: "openai",
    async generate(req) {
      calls.push({ kind: "image", req });
      if (image?.fail) throw image.fail;
      return { bytes: image?.bytes ?? Buffer.alloc(0), usage: { inputTokens: 120, cachedInputTokens: 0, outputTokens: 4000, webSearches: 0, images: 1 } };
    },
  };
  __setTestProviders({ text: { anthropic: text, openai: text }, image: { openai: img } });
}

export function resetFake() {
  __setTestProviders({});
}
