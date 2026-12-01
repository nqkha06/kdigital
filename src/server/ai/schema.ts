import "server-only";

import { z } from "zod";

import { AiError } from "./errors";

/**
 * Structured output: schema viết bằng Zod (nguồn sự thật, có giới hạn độ dài…),
 * chuyển sang JSON Schema chỉ gồm từ khoá mà cả Anthropic (`output_config.format`) và
 * OpenAI (`text.format` strict) đều hỗ trợ. Ràng buộc bị lược bỏ vẫn được kiểm tra lại bằng Zod
 * sau khi nhận kết quả.
 *
 * Quy ước cho schema AI: mọi trường đều bắt buộc (không .optional()), không union — dùng chuỗi rỗng
 * hoặc mảng rỗng thay cho null. Giữ schema phẳng để không chạm giới hạn độ phức tạp của grammar.
 */
type Json = Record<string, unknown>;

const DROP = new Set([
  "$schema",
  "minLength",
  "maxLength",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  "maxItems",
  "pattern",
  "format",
  "default",
  "title",
]);

function clean(node: unknown, path: string): unknown {
  if (Array.isArray(node)) return node.map((n, i) => clean(n, `${path}[${i}]`));
  if (!node || typeof node !== "object") return node;
  const src = node as Json;
  if ("oneOf" in src || "anyOf" in src || "not" in src || Array.isArray(src.type)) {
    throw new Error(`Schema AI không được dùng union/not (${path}).`);
  }
  const out: Json = {};
  for (const [k, v] of Object.entries(src)) {
    if (DROP.has(k)) continue;
    if (k === "minItems") {
      if (typeof v === "number" && v >= 1) out.minItems = 1;
      continue;
    }
    if (k === "properties" && v && typeof v === "object") {
      out.properties = Object.fromEntries(Object.entries(v as Json).map(([pk, pv]) => [pk, clean(pv, `${path}.${pk}`)]));
      continue;
    }
    out[k] = clean(v, `${path}.${k}`);
  }
  if (out.type === "object") {
    const keys = Object.keys((out.properties as Json | undefined) ?? {});
    const required = new Set((out.required as string[] | undefined) ?? []);
    const missing = keys.filter((k) => !required.has(k));
    if (missing.length) throw new Error(`Schema AI: trường không bắt buộc ${missing.join(", ")} tại ${path}.`);
    out.additionalProperties = false;
  }
  return out;
}

const cache = new WeakMap<z.ZodType, Json>();

/** JSON Schema an toàn cho cả hai nhà cung cấp. Ném lỗi ngay nếu schema vi phạm quy ước. */
export function toProviderSchema(schema: z.ZodType): Json {
  const hit = cache.get(schema);
  if (hit) return hit;
  const raw = z.toJSONSchema(schema, { io: "output", unrepresentable: "throw" }) as Json;
  const out = clean(raw, "$") as Json;
  if (out.type !== "object") throw new Error("Schema AI ở gốc phải là object.");
  cache.set(schema, out);
  return out;
}

/** Bóc JSON từ văn bản model trả về (chịu được ```json … ``` hoặc chữ thừa ở đầu/cuối). */
export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
    const candidate = fenced?.[1] ?? trimmed.slice(trimmed.indexOf("{"), trimmed.lastIndexOf("}") + 1);
    try {
      return JSON.parse(candidate);
    } catch {
      throw new AiError("INVALID_OUTPUT", { detail: "Không phải JSON hợp lệ." });
    }
  }
}

/** Kiểm tra kết quả theo schema Zod gốc. Trả về thông điệp lỗi ngắn gọn để gửi lại cho model khi sửa. */
export function validateStructured<T>(schema: z.ZodType<T>, data: unknown): { ok: true; data: T } | { ok: false; issues: string } {
  const parsed = schema.safeParse(data);
  if (parsed.success) return { ok: true, data: parsed.data };
  const issues = parsed.error.issues
    .slice(0, 12)
    .map((i) => `- ${i.path.join(".") || "(gốc)"}: ${i.message}`)
    .join("\n");
  return { ok: false, issues };
}
