import "server-only";

/**
 * Bảng giá (USD / 1 triệu token) để ước tính và ghi chi phí. Nguồn: trang giá chính thức của
 * Anthropic và OpenAI (tháng 11/2026). Bổ sung/ghi đè bằng AI_PRICING_OVERRIDES (JSON), ví dụ:
 *   {"openai:gpt-6.2-astra":{"input":5,"cachedInput":0.5,"output":30}}
 * Model không có trong bảng → chi phí null (vẫn ghi số token) và trang quản trị báo "chưa có giá".
 */
export interface Price {
  input: number;
  cachedInput?: number;
  output: number;
  /** Giá cho prompt dài hơn `threshold` token (vd Claude Haiku 5.5 > 100k). */
  long?: { threshold: number; input: number; cachedInput?: number; output: number };
}

const DEFAULTS: Record<string, Price> = {
  "anthropic:claude-fable-5-2": { input: 8, cachedInput: 0.2, output: 40 },
  "anthropic:claude-opus-5-5": { input: 4, cachedInput: 0.2, output: 20 },
  "anthropic:claude-sonnet-5-5": { input: 2, cachedInput: 0.1, output: 10 },
  "anthropic:claude-haiku-5-5": { input: 0.1, cachedInput: 0.01, output: 0.5, long: { threshold: 100_000, input: 0.5, cachedInput: 0.05, output: 2.5 } },
  "openai:gpt-6.2-sol": { input: 2, cachedInput: 0.1, output: 10 },
  "openai:gpt-6-luna": { input: 0.1, cachedInput: 0.01, output: 0.5 },
  // Ảnh: input = token văn bản của prompt, output = token ảnh.
  "openai:gpt-image-2.6-flare": { input: 5, cachedInput: 1.25, output: 30 },
  "openai:gpt-image-2.5-flare": { input: 5, cachedInput: 1.25, output: 30 },
};

/** USD cho mỗi lượt tìm kiếm web. */
export const WEB_SEARCH_PRICE: Record<string, number> = { anthropic: 10 / 1000, openai: 10 / 1000 };

let overrides: Record<string, Price> | null = null;
function table(): Record<string, Price> {
  if (overrides === null) {
    overrides = {};
    const raw = process.env.AI_PRICING_OVERRIDES;
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Record<string, Price>;
        for (const [k, v] of Object.entries(parsed)) {
          if (v && typeof v.input === "number" && typeof v.output === "number") overrides[k] = v;
        }
      } catch {
        // Cấu hình sai: bỏ qua, dùng bảng mặc định (đã ghi trong DEPLOY.md).
      }
    }
  }
  return { ...DEFAULTS, ...overrides };
}

export function priceOf(provider: string, model: string): Price | null {
  return table()[`${provider}:${model}`] ?? null;
}

export interface UsageNumbers {
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  webSearches: number;
  images: number;
}

/** Chi phí USD của một lần gọi; null khi model chưa có giá. */
export function costOf(provider: string, model: string, u: UsageNumbers, opts: { imageFallbackUsd?: number | null } = {}): number | null {
  const search = u.webSearches * (WEB_SEARCH_PRICE[provider] ?? 0);
  const p = priceOf(provider, model);
  const tokens = u.inputTokens + u.cachedInputTokens + u.outputTokens;
  if (!p) return null;
  if (u.images > 0 && tokens === 0) {
    // API ảnh không trả số token → dùng giá ước tính/ảnh nếu có cấu hình.
    return opts.imageFallbackUsd != null ? round(opts.imageFallbackUsd * u.images) : null;
  }
  const promptTokens = u.inputTokens + u.cachedInputTokens;
  const tier = p.long && promptTokens > p.long.threshold ? p.long : p;
  const cost =
    (u.inputTokens * tier.input + u.cachedInputTokens * (tier.cachedInput ?? tier.input) + u.outputTokens * tier.output) / 1_000_000 + search;
  return round(cost);
}

/** Ước tính trần chi phí của một lần gọi (dùng kiểm tra ngân sách trước khi chạy). */
export function estimateCallCost(provider: string, model: string, inputTokens: number, maxOutputTokens: number): number {
  const p = priceOf(provider, model);
  if (!p) return 0;
  return round((inputTokens * p.input + maxOutputTokens * 0.6 * p.output) / 1_000_000);
}

const round = (n: number) => Math.round(n * 1_000_000) / 1_000_000;
