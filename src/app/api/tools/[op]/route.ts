import { NextResponse, type NextRequest } from "next/server";

import { logger } from "@/server/logger";
import { rateLimit } from "@/server/rate-limit";
import { getRequestMeta } from "@/server/request-meta";
import { TOOL_LIMITS, ToolError } from "@/server/tools/engine";
import { ops } from "@/server/tools/ops";

/**
 * Xử lý PDF phía máy chủ (Ghostscript, qpdf, LibreOffice).
 * Một file mỗi yêu cầu; file nằm trong thư mục tạm riêng và bị xoá ngay sau khi trả kết quả.
 */
export async function POST(request: NextRequest, { params }: RouteContext<"/api/tools/[op]">) {
  const { op } = await params;
  const handler = ops[op];
  if (!handler) return NextResponse.json({ error: "Công cụ không tồn tại." }, { status: 404 });

  const { ipHash } = await getRequestMeta();
  const rl = rateLimit(`tools:${ipHash}`, { limit: 30, windowMs: 10 * 60_000 });
  if (!rl.ok) return NextResponse.json({ error: "Bạn đã xử lý quá nhiều file trong thời gian ngắn. Vui lòng thử lại sau ít phút." }, { status: 429, headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) } });

  const len = Number(request.headers.get("content-length") ?? 0);
  if (len > TOOL_LIMITS.maxBytes + 1024 * 1024) return NextResponse.json({ error: `File vượt quá ${TOOL_LIMITS.maxBytes / 1024 / 1024} MB.` }, { status: 413 });

  let file: File | null = null;
  let options: Record<string, unknown> = {};
  try {
    const form = await request.formData();
    const f = form.get("file");
    if (f instanceof File) file = f;
    const raw = form.get("options");
    if (typeof raw === "string" && raw.length < 10_000) options = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }
  if (!file || file.size === 0) return NextResponse.json({ error: "Chưa có file." }, { status: 400 });
  if (file.size > TOOL_LIMITS.maxBytes) return NextResponse.json({ error: `File vượt quá ${TOOL_LIMITS.maxBytes / 1024 / 1024} MB.` }, { status: 413 });

  const started = Date.now();
  try {
    const out = await handler({ name: file.name, bytes: Buffer.from(await file.arrayBuffer()) }, options);
    logger.info("tools.done", { op, inBytes: file.size, outBytes: out.bytes.length, ms: Date.now() - started });
    return new NextResponse(new Uint8Array(out.bytes), {
      headers: {
        "Content-Type": out.type,
        "Content-Disposition": `attachment; filename="${out.name.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "")}"; filename*=UTF-8''${encodeURIComponent(out.name)}`,
        "Cache-Control": "no-store",
        ...(out.note ? { "X-Tool-Note": encodeURIComponent(out.note) } : {}),
      },
    });
  } catch (e) {
    if (e instanceof ToolError) return NextResponse.json({ error: e.message }, { status: e.status });
    logger.error("tools.failed", { op, error: e as Error });
    return NextResponse.json({ error: "Có lỗi khi xử lý file. Vui lòng thử lại." }, { status: 500 });
  }
}
