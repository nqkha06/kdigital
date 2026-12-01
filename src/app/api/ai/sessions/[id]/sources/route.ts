import { NextResponse, type NextRequest } from "next/server";

import { isAiError } from "@/server/ai/errors";
import { extractDocument } from "@/server/ai/extract";
import { addFileSource } from "@/server/ai/stages/research";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { rateLimit } from "@/server/rate-limit";
import { aiUser, noStore } from "../../../_auth";

/**
 * Tải tệp tham khảo (PDF có lớp chữ, TXT, Markdown, HTML; tối đa 5 MB).
 * Chỉ lưu văn bản trích ra vào phiên — không lưu tệp gốc.
 */
const MAX_BYTES = 5 * 1024 * 1024;

function sniff(buf: Buffer, name: string): string | null {
  if (buf.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  // Tệp văn bản: không chứa byte NUL trong 8 KB đầu.
  if (buf.subarray(0, 8192).includes(0)) return null;
  if (/\.html?$/i.test(name)) return "text/html";
  if (/\.(md|markdown)$/i.test(name)) return "text/markdown";
  if (/\.txt$/i.test(name)) return "text/plain";
  return null;
}

export async function POST(request: NextRequest, { params }: RouteContext<"/api/ai/sessions/[id]/sources">) {
  const user = await aiUser();
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  if (!rateLimit(`ai-src:${user.id}`, { limit: 20, windowMs: 10 * 60_000 }).ok) {
    return NextResponse.json({ error: "Tải lên quá nhiều tệp. Thử lại sau ít phút." }, { status: 429, headers: noStore });
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES + 64 * 1024) return NextResponse.json({ error: "Tệp lớn hơn 5 MB." }, { status: 413 });
  const exists = await db.editorialSession.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "Không tìm thấy phiên." }, { status: 404 });

  let file: File | null = null;
  try {
    const f = (await request.formData()).get("file");
    if (f instanceof File) file = f;
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }
  if (!file || file.size === 0) return NextResponse.json({ error: "Chưa chọn tệp." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Tệp lớn hơn 5 MB." }, { status: 413 });

  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf, file.name);
  if (!type) return NextResponse.json({ error: "Chỉ hỗ trợ PDF, TXT, Markdown hoặc HTML." }, { status: 415 });
  try {
    const doc = await extractDocument(type, buf);
    if (doc.text.trim().length < 50) return NextResponse.json({ error: "Không đọc được nội dung văn bản trong tệp." }, { status: 422 });
    const name = file.name.replace(/[^\p{L}\p{N}._ -]/gu, "").slice(0, 150) || "tai-lieu";
    await addFileSource(id, { name, text: doc.text, truncated: doc.truncated });
    return NextResponse.json({ ok: true, chars: doc.text.length, truncated: doc.truncated }, { headers: noStore });
  } catch (e) {
    if (isAiError(e)) return NextResponse.json({ error: e.message }, { status: 422 });
    logger.error("ai.source_upload_failed", { error: e as Error });
    return NextResponse.json({ error: "Không xử lý được tệp." }, { status: 500 });
  }
}
