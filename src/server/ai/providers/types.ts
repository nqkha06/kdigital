import type { UsageNumbers } from "../pricing";

export type ProviderUsage = UsageNumbers;

export const emptyUsage = (): ProviderUsage => ({ inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, webSearches: 0, images: 0 });

export function addUsage(a: ProviderUsage, b: ProviderUsage): ProviderUsage {
  return {
    inputTokens: a.inputTokens + b.inputTokens,
    cachedInputTokens: a.cachedInputTokens + b.cachedInputTokens,
    outputTokens: a.outputTokens + b.outputTokens,
    webSearches: a.webSearches + b.webSearches,
    images: a.images + b.images,
  };
}

export type StopReason = "end" | "refusal" | "max_tokens";

export interface StructuredRequest {
  model: string;
  system: string;
  prompt: string;
  /** JSON Schema đã qua toProviderSchema. */
  schema: Record<string, unknown>;
  schemaName: string;
  maxOutputTokens: number;
  signal: AbortSignal;
  /** Lượt sửa lỗi: câu trả lời trước của model + phản hồi lỗi. */
  repair?: { previous: string; feedback: string };
}

export interface StructuredResult {
  text: string;
  stop: StopReason;
  usage: ProviderUsage;
}

export interface Citation {
  url: string;
  title: string;
  citedText: string;
}

export interface ResearchRequest {
  model: string;
  system: string;
  prompt: string;
  maxSearches: number;
  maxOutputTokens: number;
  signal: AbortSignal;
}

export interface ResearchResult {
  /** Văn bản theo đoạn, mỗi đoạn kèm trích dẫn do API trả về (không phải do model tự khai). */
  segments: { text: string; citations: Citation[] }[];
  /** Mọi kết quả tìm kiếm API đã đọc (kể cả không được trích dẫn). */
  results: { url: string; title: string; pageAge?: string }[];
  stop: StopReason;
  usage: ProviderUsage;
}

export interface TextProvider {
  readonly id: "anthropic" | "openai";
  structured(req: StructuredRequest): Promise<StructuredResult>;
  research(req: ResearchRequest): Promise<ResearchResult>;
}

export interface ImageRequest {
  model: string;
  prompt: string;
  size: "1536x1024" | "1024x1024" | "1024x1536";
  quality: "low" | "medium" | "high";
  signal: AbortSignal;
}

export interface ImageResult {
  bytes: Buffer;
  usage: ProviderUsage;
}

export interface ImageProvider {
  readonly id: "openai";
  generate(req: ImageRequest): Promise<ImageResult>;
}
