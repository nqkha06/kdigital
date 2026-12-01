import "server-only";

/**
 * Cấu hình AI đọc từ biến môi trường. Business logic chỉ hỏi "model cho tác vụ X",
 * không biết tên model hay nhà cung cấp cụ thể.
 *
 * AI_MODEL_<TASK> nhận "provider:model" (vd "anthropic:claude-opus-5-5") hoặc chỉ "model"
 * (dùng AI_TEXT_PROVIDER). Xem DEPLOY.md để biết toàn bộ biến.
 */
export type TextProviderId = "anthropic" | "openai";
export type ImageProviderId = "openai";
export type TextTask = "research" | "outline" | "draft" | "review" | "seo" | "assist" | "imageConcept";

export interface ModelRef<P extends string = string> {
  provider: P;
  model: string;
}

/** Model mặc định khi không cấu hình AI_MODEL_<TASK>. Thay đổi ở đây, không rải trong code. */
const DEFAULT_TEXT_MODELS: Record<TextProviderId, Record<TextTask, string>> = {
  anthropic: {
    research: "claude-sonnet-5-5",
    outline: "claude-opus-5-5",
    draft: "claude-opus-5-5",
    review: "claude-sonnet-5-5",
    seo: "claude-sonnet-5-5",
    assist: "claude-sonnet-5-5",
    imageConcept: "claude-sonnet-5-5",
  },
  openai: {
    research: "gpt-6.2-sol",
    outline: "gpt-6.2-sol",
    draft: "gpt-6.2-sol",
    review: "gpt-6.2-sol",
    seo: "gpt-6.2-sol",
    assist: "gpt-6.2-sol",
    imageConcept: "gpt-6.2-sol",
  },
};

const DEFAULT_IMAGE_MODEL = "gpt-image-2.6-flare";

/** Giới hạn token đầu ra cho mỗi lần gọi (gồm cả phần "suy nghĩ" của model có adaptive thinking). */
export const MAX_OUTPUT_TOKENS: Record<TextTask, number> = {
  research: 12_000,
  outline: 10_000,
  draft: 16_000,
  review: 12_000,
  seo: 8_000,
  assist: 6_000,
  imageConcept: 8_000,
};

/** Thời gian tối đa cho một lần gọi nhà cung cấp. */
export const CALL_TIMEOUT_MS: Record<TextTask | "image", number> = {
  research: 300_000,
  outline: 180_000,
  draft: 240_000,
  review: 180_000,
  seo: 150_000,
  assist: 90_000,
  imageConcept: 150_000,
  image: 240_000,
};

const ENV_KEY: Record<TextTask, string> = {
  research: "AI_MODEL_RESEARCH",
  outline: "AI_MODEL_OUTLINE",
  draft: "AI_MODEL_DRAFT",
  review: "AI_MODEL_REVIEW",
  seo: "AI_MODEL_SEO",
  assist: "AI_MODEL_ASSIST",
  imageConcept: "AI_MODEL_IMAGE_CONCEPT",
};

const env = (k: string) => {
  const v = process.env[k]?.trim();
  return v ? v : undefined;
};

const num = (k: string, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  const v = Number(env(k));
  return Number.isFinite(v) && env(k) !== undefined ? Math.min(max, Math.max(min, v)) : fallback;
};

export function hasKey(provider: TextProviderId | ImageProviderId) {
  return provider === "anthropic" ? !!env("ANTHROPIC_API_KEY") : !!env("OPENAI_API_KEY");
}

function defaultTextProvider(): TextProviderId | null {
  const chosen = env("AI_TEXT_PROVIDER");
  if (chosen === "anthropic" || chosen === "openai") return chosen;
  if (hasKey("anthropic")) return "anthropic";
  if (hasKey("openai")) return "openai";
  return null;
}

function parseRef(raw: string, fallbackProvider: TextProviderId | null): ModelRef<TextProviderId> | null {
  const idx = raw.indexOf(":");
  if (idx > 0) {
    const p = raw.slice(0, idx);
    if (p === "anthropic" || p === "openai") return { provider: p, model: raw.slice(idx + 1) };
    return null;
  }
  return fallbackProvider ? { provider: fallbackProvider, model: raw } : null;
}

/** Model cho một tác vụ văn bản, hoặc null nếu chưa cấu hình được (thiếu khoá API). */
export function textModelFor(task: TextTask): ModelRef<TextProviderId> | null {
  const provider = defaultTextProvider();
  const raw = env(ENV_KEY[task]);
  const ref = raw ? parseRef(raw, provider) : provider ? { provider, model: DEFAULT_TEXT_MODELS[provider][task] } : null;
  if (!ref || !hasKey(ref.provider)) return null;
  return ref;
}

export function imageModel(): ModelRef<ImageProviderId> | null {
  const raw = env("AI_IMAGE_MODEL") ?? `openai:${DEFAULT_IMAGE_MODEL}`;
  const model = raw.startsWith("openai:") ? raw.slice(7) : raw;
  if (raw.includes(":") && !raw.startsWith("openai:")) return null;
  return hasKey("openai") ? { provider: "openai", model } : null;
}

export const aiConfig = {
  get anthropic() {
    return {
      apiKey: env("ANTHROPIC_API_KEY"),
      baseUrl: (env("ANTHROPIC_BASE_URL") ?? "https://api.anthropic.com").replace(/\/$/, ""),
      version: env("ANTHROPIC_VERSION") ?? "2026-10-21",
    };
  },
  get openai() {
    return {
      apiKey: env("OPENAI_API_KEY"),
      baseUrl: (env("OPENAI_BASE_URL") ?? "https://api.openai.com/v1").replace(/\/$/, ""),
      organization: env("OPENAI_ORGANIZATION"),
    };
  },
  get webSearch() {
    return { enabled: env("AI_WEB_SEARCH") !== "off", maxUses: num("AI_WEB_SEARCH_MAX_USES", 5, 1, 20) };
  },
  get image() {
    const q = env("AI_IMAGE_QUALITY");
    const quality: "low" | "medium" | "high" = q === "low" || q === "high" ? q : "medium";
    return {
      quality,
      /** USD/ảnh khi API không trả số token (để ước tính chi phí). Trống = không ước tính. */
      fallbackCostUsd: env("AI_IMAGE_COST_FALLBACK_USD") ? num("AI_IMAGE_COST_FALLBACK_USD", 0, 0, 10) : null,
    };
  },
  get worker() {
    return {
      enabled: env("AI_WORKER") !== "off",
      concurrency: num("AI_WORKER_CONCURRENCY", 2, 1, 8),
      pollMs: num("AI_WORKER_POLL_MS", 2000, 250, 60_000),
    };
  },
  get limits() {
    return {
      monthlyBudgetUsd: num("AI_MONTHLY_BUDGET_USD", 50, 0),
      userMonthlyBudgetUsd: num("AI_USER_MONTHLY_BUDGET_USD", 20, 0),
      monthlyImageLimit: num("AI_MONTHLY_IMAGE_LIMIT", 60, 0),
      userJobsPerHour: num("AI_USER_JOBS_PER_HOUR", 60, 1),
      maxActiveJobsPerUser: num("AI_MAX_ACTIVE_JOBS_PER_USER", 3, 1, 20),
    };
  },
};

/** Tóm tắt cấu hình cho trang quản trị (không lộ khoá API). */
export function describeConfig() {
  const tasks = (Object.keys(ENV_KEY) as TextTask[]).map((t) => ({ task: t, model: textModelFor(t) }));
  return {
    textProvider: defaultTextProvider(),
    keys: { anthropic: hasKey("anthropic"), openai: hasKey("openai") },
    tasks,
    image: imageModel(),
    webSearch: aiConfig.webSearch,
    worker: aiConfig.worker,
    limits: aiConfig.limits,
  };
}
