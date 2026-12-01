import "server-only";

import { AiError, httpError, toAiError } from "../errors";

/** POST JSON tới nhà cung cấp; lỗi HTTP/mạng được chuẩn hoá thành AiError. */
export async function postJson(provider: string, url: string, headers: Record<string, string>, body: unknown, signal: AbortSignal): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal });
  } catch (e) {
    throw toAiError(e, signal);
  }
  let text: string;
  try {
    text = await res.text();
  } catch (e) {
    throw toAiError(e, signal);
  }
  if (!res.ok) throw httpError(provider, res.status, text, res.headers.get("retry-after"));
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new AiError("PROVIDER_UNAVAILABLE", { detail: `${provider}: phản hồi không phải JSON (HTTP ${res.status}).` });
  }
}

export const asObj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
export const asArr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const asNum = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
export const asStr = (v: unknown): string => (typeof v === "string" ? v : "");
