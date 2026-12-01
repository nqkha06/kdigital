"use client";

import type { OutputFile } from "./files";

/** Gửi file lên API xử lý của KDigital. File được xoá ngay sau khi trả kết quả. */
export async function runServerTool(op: string, files: File[], options: Record<string, string | number | boolean> = {}): Promise<OutputFile & { note?: string }> {
  const fd = new FormData();
  for (const f of files) fd.append("file", f);
  fd.append("options", JSON.stringify(options));
  let res: Response;
  try {
    res = await fetch(`/api/tools/${op}`, { method: "POST", body: fd });
  } catch {
    throw new Error("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
  }
  if (!res.ok) {
    let msg = `Xử lý thất bại (mã ${res.status}).`;
    try {
      const j = (await res.json()) as { error?: string };
      if (j.error) msg = j.error;
    } catch {}
    throw new Error(msg);
  }
  const cd = res.headers.get("content-disposition") ?? "";
  const m = /filename\*=UTF-8''([^;]+)/i.exec(cd);
  const name = m ? decodeURIComponent(m[1]) : "ket-qua.pdf";
  const note = res.headers.get("x-tool-note");
  return { name, blob: await res.blob(), note: note ? decodeURIComponent(note) : undefined };
}
