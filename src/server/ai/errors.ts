/**
 * Lỗi của hệ thống AI. Mỗi lỗi có mã ổn định (lưu vào AiJob.errorCode), thông điệp cho người dùng
 * và cờ `retryable` — worker chỉ thử lại những lỗi tạm thời (mạng, 429, 5xx, hết thời gian).
 */
export type AiErrorCode =
  | "NOT_CONFIGURED"
  | "PROVIDER_AUTH"
  | "PROVIDER_QUOTA"
  | "RATE_LIMITED"
  | "PROVIDER_UNAVAILABLE"
  | "TIMEOUT"
  | "CANCELLED"
  | "INVALID_OUTPUT"
  | "REFUSED"
  | "OUTPUT_TRUNCATED"
  | "BAD_REQUEST"
  | "BUDGET_EXCEEDED"
  | "LIMIT_EXCEEDED"
  | "INPUT_INVALID"
  | "SOURCE_FETCH_FAILED"
  | "STORAGE_FAILED"
  | "CONFLICT"
  | "INTERNAL";

const DEFAULT_MESSAGES: Record<AiErrorCode, string> = {
  NOT_CONFIGURED: "Chưa cấu hình nhà cung cấp AI cho tác vụ này.",
  PROVIDER_AUTH: "Khoá API của nhà cung cấp AI không hợp lệ hoặc không có quyền dùng model này.",
  PROVIDER_QUOTA: "Tài khoản nhà cung cấp AI đã hết hạn mức hoặc hết tiền.",
  RATE_LIMITED: "Nhà cung cấp AI đang giới hạn tần suất. Hệ thống sẽ thử lại.",
  PROVIDER_UNAVAILABLE: "Nhà cung cấp AI đang gặp sự cố. Hệ thống sẽ thử lại.",
  TIMEOUT: "Tác vụ AI chạy quá thời gian cho phép.",
  CANCELLED: "Tác vụ đã bị huỷ.",
  INVALID_OUTPUT: "AI trả về dữ liệu không đúng cấu trúc.",
  REFUSED: "AI từ chối thực hiện yêu cầu này.",
  OUTPUT_TRUNCATED: "Kết quả AI bị cắt ngắn do vượt giới hạn độ dài.",
  BAD_REQUEST: "Yêu cầu gửi tới nhà cung cấp AI không hợp lệ.",
  BUDGET_EXCEEDED: "Đã chạm ngân sách AI của tháng này.",
  LIMIT_EXCEEDED: "Bạn đã chạy quá nhiều tác vụ AI trong thời gian ngắn.",
  INPUT_INVALID: "Dữ liệu đầu vào không hợp lệ.",
  SOURCE_FETCH_FAILED: "Không đọc được nguồn tham khảo.",
  STORAGE_FAILED: "Không lưu được tệp vào kho media.",
  CONFLICT: "Nội dung đã bị thay đổi ở nơi khác.",
  INTERNAL: "Lỗi hệ thống khi chạy tác vụ AI.",
};

const RETRYABLE: ReadonlySet<AiErrorCode> = new Set(["RATE_LIMITED", "PROVIDER_UNAVAILABLE", "TIMEOUT"]);

export class AiError extends Error {
  readonly code: AiErrorCode;
  readonly retryable: boolean;
  readonly retryAfterMs?: number;
  /** Chi tiết kỹ thuật cho log (không hiển thị cho người dùng, không chứa khoá API). */
  readonly detail?: string;

  constructor(code: AiErrorCode, opts: { message?: string; retryable?: boolean; retryAfterMs?: number; detail?: string; cause?: unknown } = {}) {
    super(opts.message ?? DEFAULT_MESSAGES[code], { cause: opts.cause });
    this.name = "AiError";
    this.code = code;
    this.retryable = opts.retryable ?? RETRYABLE.has(code);
    this.retryAfterMs = opts.retryAfterMs;
    this.detail = opts.detail;
  }
}

export function isAiError(e: unknown): e is AiError {
  return e instanceof AiError;
}

/** Chuẩn hoá lỗi bất kỳ (abort, lỗi mạng…) thành AiError. */
export function toAiError(e: unknown, signal?: AbortSignal): AiError {
  if (e instanceof AiError) return e;
  if (signal?.aborted) {
    const reason = signal.reason;
    if (reason instanceof AiError) return reason;
    if (reason instanceof DOMException && reason.name === "TimeoutError") return new AiError("TIMEOUT");
    return new AiError("CANCELLED");
  }
  if (e instanceof DOMException && e.name === "TimeoutError") return new AiError("TIMEOUT");
  if (e instanceof DOMException && e.name === "AbortError") return new AiError("CANCELLED");
  if (e instanceof TypeError) {
    // fetch() ném TypeError khi lỗi mạng (DNS, kết nối bị ngắt…).
    return new AiError("PROVIDER_UNAVAILABLE", { detail: e.message, cause: e });
  }
  return new AiError("INTERNAL", { detail: e instanceof Error ? e.message : String(e), cause: e });
}

/** Ánh xạ mã HTTP của nhà cung cấp → AiError. */
export function httpError(provider: string, status: number, body: string, retryAfterHeader: string | null): AiError {
  const detail = `${provider} HTTP ${status}: ${body.slice(0, 400)}`;
  const retryAfterMs = parseRetryAfter(retryAfterHeader);
  const lower = body.toLowerCase();
  if (status === 401 || status === 403) return new AiError("PROVIDER_AUTH", { detail });
  if (lower.includes("credit balance") || lower.includes("insufficient_quota") || lower.includes("billing") || status === 402) {
    return new AiError("PROVIDER_QUOTA", { detail });
  }
  if (status === 429) return new AiError("RATE_LIMITED", { detail, retryAfterMs });
  if (status === 408) return new AiError("TIMEOUT", { detail, retryable: true });
  if (status >= 500) return new AiError("PROVIDER_UNAVAILABLE", { detail, retryAfterMs });
  if (status === 404) return new AiError("NOT_CONFIGURED", { message: "Model AI được cấu hình không tồn tại hoặc tài khoản chưa được cấp quyền.", detail });
  if (status === 413) return new AiError("INPUT_INVALID", { message: "Nội dung gửi cho AI quá dài.", detail });
  return new AiError("BAD_REQUEST", { detail });
}

function parseRetryAfter(v: string | null): number | undefined {
  if (!v) return undefined;
  const s = Number(v);
  if (Number.isFinite(s)) return Math.min(120_000, Math.max(0, s * 1000));
  const d = Date.parse(v);
  return Number.isNaN(d) ? undefined : Math.min(120_000, Math.max(0, d - Date.now()));
}
