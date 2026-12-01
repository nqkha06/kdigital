import "server-only";

import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

/** Lỗi hiển thị được cho người dùng (tiếng Việt). */
export class ToolError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export const TOOL_LIMITS = {
  maxBytes: Number(process.env.TOOLS_MAX_MB ?? 50) * 1024 * 1024,
  concurrency: Math.max(1, Number(process.env.TOOLS_CONCURRENCY ?? 2)),
  timeoutMs: Number(process.env.TOOLS_TIMEOUT_S ?? 120) * 1000,
};

/* ---------------------------------------------------------------- Hàng đợi */

let active = 0;
const waiting: (() => void)[] = [];

/** Giới hạn số tác vụ nặng chạy cùng lúc (Ghostscript, LibreOffice tốn CPU/RAM). */
export async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= TOOL_LIMITS.concurrency) {
    if (waiting.length >= 20) throw new ToolError("Máy chủ đang bận. Vui lòng thử lại sau ít phút.", 503);
    await new Promise<void>((resolve) => waiting.push(resolve));
  }
  active++;
  try {
    return await fn();
  } finally {
    active--;
    waiting.shift()?.();
  }
}

/* ---------------------------------------------------------------- Thư mục tạm */

/** Tạo thư mục tạm riêng cho mỗi yêu cầu và xoá ngay khi xong (kể cả khi lỗi). */
export async function withTempDir<T>(fn: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "kd-tools-"));
  try {
    return await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

/* ---------------------------------------------------------------- Chạy lệnh */

export async function run(bin: string, args: string[], opts: { cwd: string; env?: Record<string, string>; okCodes?: number[]; timeoutMs?: number }) {
  return new Promise<{ code: number; stderr: string; stdout: string }>((resolve, reject) => {
    // Không qua shell: tham số được truyền nguyên vẹn, không thể chèn lệnh.
    const child = spawn(bin, args, { cwd: opts.cwd, env: { PATH: process.env.PATH ?? "/usr/bin:/bin", HOME: opts.cwd, LANG: "C.UTF-8", ...opts.env } as unknown as NodeJS.ProcessEnv, stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    let stdout = "";
    child.stdout.on("data", (d: Buffer) => (stdout = (stdout + d.toString()).slice(-8000)));
    child.stderr.on("data", (d: Buffer) => (stderr = (stderr + d.toString()).slice(-8000)));
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new ToolError("Xử lý quá lâu nên đã dừng. Hãy thử file nhỏ hơn.", 504));
    }, opts.timeoutMs ?? TOOL_LIMITS.timeoutMs);
    child.on("error", (e: NodeJS.ErrnoException) => {
      clearTimeout(timer);
      reject(e.code === "ENOENT" ? new ToolError("Máy chủ chưa cài công cụ xử lý cần thiết.", 501) : e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      const c = code ?? -1;
      if (c === 0 || opts.okCodes?.includes(c)) resolve({ code: c, stderr, stdout });
      else reject(Object.assign(new Error(`${bin} exited ${c}: ${stderr.slice(-500)}`), { code: c, stderr }));
    });
  });
}

/** Ghi tham số ra file để mật khẩu không hiện trong danh sách tiến trình (qpdf @file). */
export async function argFile(dir: string, args: string[]) {
  const p = path.join(dir, `args-${randomBytes(4).toString("hex")}.txt`);
  await writeFile(p, args.join("\n"), { mode: 0o600 });
  return `@${p}`;
}
