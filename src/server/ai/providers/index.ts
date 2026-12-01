import "server-only";

import { anthropicProvider } from "./anthropic";
import { openaiImageProvider, openaiProvider } from "./openai";
import type { ImageProvider, TextProvider } from "./types";

const textProviders: Record<string, TextProvider> = { anthropic: anthropicProvider, openai: openaiProvider };
const imageProviders: Record<string, ImageProvider> = { openai: openaiImageProvider };

/** Chỉ dùng trong test (tests/ai): thay adapter thật bằng bản giả để mô phỏng lỗi. */
const overrides: { text: Partial<Record<string, TextProvider>>; image: Partial<Record<string, ImageProvider>> } = { text: {}, image: {} };

export function textProvider(id: string): TextProvider {
  const p = overrides.text[id] ?? textProviders[id];
  if (!p) throw new Error(`Nhà cung cấp AI không hỗ trợ: ${id}`);
  return p;
}

export function imageProvider(id: string): ImageProvider {
  const p = overrides.image[id] ?? imageProviders[id];
  if (!p) throw new Error(`Nhà cung cấp ảnh không hỗ trợ: ${id}`);
  return p;
}

export function __setTestProviders(next: { text?: Partial<Record<string, TextProvider>>; image?: Partial<Record<string, ImageProvider>> }) {
  if (process.env.NODE_ENV === "production") throw new Error("Không dùng provider giả ở production.");
  overrides.text = next.text ?? {};
  overrides.image = next.image ?? {};
}
