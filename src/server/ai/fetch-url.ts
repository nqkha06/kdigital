import "server-only";

import { lookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import { isIP, type LookupFunction } from "node:net";

import { AiError } from "./errors";

/**
 * Tải URL tham khảo do người dùng nhập, chống SSRF:
 * - Chỉ http/https, cổng 80/443, không có user:pass trong URL.
 * - Địa chỉ IP được kiểm tra NGAY lúc kết nối (hook `lookup` của socket) → chặn cả DNS rebinding.
 * - Chặn loopback, mạng nội bộ, link-local (gồm metadata 169.254.169.254), CGNAT, multicast, IPv6 ULA…
 * - Tự xử lý redirect (tối đa 3), kiểm tra lại từng bước. Giới hạn dung lượng và thời gian.
 */
export const FETCH_LIMITS = { maxBytes: 3 * 1024 * 1024, timeoutMs: 12_000, maxRedirects: 3 };

const ALLOWED_TYPES = ["text/html", "application/xhtml+xml", "text/plain", "text/markdown", "application/pdf"];

function ipv4ToInt(ip: string) {
  return ip.split(".").reduce((acc, p) => (acc << 8) + Number(p), 0) >>> 0;
}

const V4_BLOCKS: [string, number][] = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
];

/** true nếu IP không được phép truy cập (nội bộ, đặc biệt). */
export function isBlockedIp(ip: string): boolean {
  const kind = isIP(ip);
  if (kind === 4) {
    const n = ipv4ToInt(ip);
    return V4_BLOCKS.some(([base, bits]) => {
      const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
      return (n & mask) === (ipv4ToInt(base) & mask);
    });
  }
  if (kind === 6) {
    const v = ip.toLowerCase();
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isBlockedIp(mapped[1]);
    if (v.startsWith("::ffff:")) return true;
    if (v === "::" || v === "::1") return true;
    const first = parseInt(v.split(":")[0] || "0", 16);
    if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
    if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    if ((first & 0xff00) === 0xff00) return true; // multicast
    if (v.startsWith("64:ff9b:") || v.startsWith("2001:db8:") || v.startsWith("100::")) return true;
    return false;
  }
  return true;
}

export function checkUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new AiError("SOURCE_FETCH_FAILED", { message: `URL không hợp lệ: ${raw.slice(0, 120)}` });
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new AiError("SOURCE_FETCH_FAILED", { message: "Chỉ hỗ trợ URL http/https." });
  if (url.username || url.password) throw new AiError("SOURCE_FETCH_FAILED", { message: "URL không được chứa thông tin đăng nhập." });
  if (url.port && url.port !== "80" && url.port !== "443") throw new AiError("SOURCE_FETCH_FAILED", { message: "Chỉ hỗ trợ cổng 80/443." });
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) && isBlockedIp(host)) throw new AiError("SOURCE_FETCH_FAILED", { message: "Không được truy cập địa chỉ nội bộ." });
  if (/^(localhost|.*\.local|.*\.internal|.*\.localhost)$/i.test(host)) throw new AiError("SOURCE_FETCH_FAILED", { message: "Không được truy cập địa chỉ nội bộ." });
  return url;
}

/** Hook DNS: chạy cho mỗi kết nối, từ chối nếu IP phân giải ra bị chặn. */
const safeLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = Array.isArray(addresses) ? addresses : [{ address: addresses as unknown as string, family: 4 }];
    const bad = list.find((a) => isBlockedIp(a.address));
    if (bad || list.length === 0) {
      const e = Object.assign(new Error(`Blocked address for ${hostname}`), { code: "EBLOCKED" });
      return callback(e, "", 4);
    }
    if ((options as { all?: boolean }).all) return (callback as unknown as (e: null, a: typeof list) => void)(null, list);
    return callback(null, list[0].address, list[0].family);
  });
};

export interface FetchedDoc {
  url: string;
  finalUrl: string;
  contentType: string;
  body: Buffer;
}

function requestOnce(url: URL, signal: AbortSignal): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const mod = url.protocol === "https:" ? https : http;
    const req = mod.request(
      url,
      {
        method: "GET",
        lookup: safeLookup,
        signal,
        headers: {
          "user-agent": "KDigitalEditorialBot/1.0 (+https://kdigital.vn)",
          accept: "text/html,application/xhtml+xml,text/plain,text/markdown,application/pdf;q=0.8,*/*;q=0.1",
          "accept-encoding": "identity",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, headers: res.headers, body: Buffer.alloc(0) });
        }
        const declared = Number(res.headers["content-length"] ?? 0);
        if (declared > FETCH_LIMITS.maxBytes) {
          res.destroy();
          return reject(new AiError("SOURCE_FETCH_FAILED", { message: "Tài liệu quá lớn (tối đa 3 MB)." }));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > FETCH_LIMITS.maxBytes) {
            res.destroy();
            reject(new AiError("SOURCE_FETCH_FAILED", { message: "Tài liệu quá lớn (tối đa 3 MB)." }));
            return;
          }
          chunks.push(c);
        });
        res.on("end", () => resolve({ status, headers: res.headers, body: Buffer.concat(chunks) }));
        res.on("error", reject);
      },
    );
    req.on("error", (e: NodeJS.ErrnoException) => {
      if (e.code === "EBLOCKED") reject(new AiError("SOURCE_FETCH_FAILED", { message: "Không được truy cập địa chỉ nội bộ." }));
      else if (signal.aborted) reject(new AiError("SOURCE_FETCH_FAILED", { message: "Hết thời gian tải tài liệu." }));
      else reject(new AiError("SOURCE_FETCH_FAILED", { message: `Không tải được ${url.hostname}.`, detail: e.message }));
    });
    req.end();
  });
}

export async function fetchUrlSafely(raw: string, parentSignal?: AbortSignal): Promise<FetchedDoc> {
  const signal = parentSignal ? AbortSignal.any([parentSignal, AbortSignal.timeout(FETCH_LIMITS.timeoutMs)]) : AbortSignal.timeout(FETCH_LIMITS.timeoutMs);
  let url = checkUrl(raw);
  for (let hop = 0; hop <= FETCH_LIMITS.maxRedirects; hop++) {
    const res = await requestOnce(url, signal);
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.location;
      if (!loc) throw new AiError("SOURCE_FETCH_FAILED", { message: "Chuyển hướng không hợp lệ." });
      url = checkUrl(new URL(loc, url).toString());
      continue;
    }
    if (res.status >= 400) throw new AiError("SOURCE_FETCH_FAILED", { message: `${url.hostname} trả về lỗi ${res.status}.` });
    const contentType = String(res.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
    if (!ALLOWED_TYPES.includes(contentType)) throw new AiError("SOURCE_FETCH_FAILED", { message: `Không hỗ trợ loại tài liệu ${contentType || "không rõ"}.` });
    return { url: raw, finalUrl: url.toString(), contentType, body: res.body };
  }
  throw new AiError("SOURCE_FETCH_FAILED", { message: "Quá nhiều lần chuyển hướng." });
}
