import "server-only";

import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { run, ToolError, withSlot, withTempDir } from "./engine";
import { assertPdf, base, num, type Input, type Options, type Output } from "./shared";

export const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const MODES = new Set(["auto", "layout", "text"]);
const LANGS = new Set(["vie", "eng", "vie+eng"]);
const MAX_PAGES = Number(process.env.TOOLS_DOCX_MAX_PAGES ?? 100);
const OCR_MAX_PAGES = Number(process.env.TOOLS_OCR_MAX_PAGES ?? 50);

/**
 * Python có PyMuPDF + python-docx: TOOLS_PYTHON → /opt/pdf2docx (Docker) → .venv-tools của dự án (máy dev) → python3.
 * Script chuyển đổi: scripts/tools/pdf_to_docx.py + engine bố cục kd_pdf2docx.py (Dockerfile sao chép vào /app/scripts/tools).
 */
function pythonBin() {
  const candidates = [process.env.TOOLS_PYTHON, "/opt/pdf2docx/bin/python3", path.join(process.cwd(), ".venv-tools/bin/python3")];
  return candidates.find((p) => p && existsSync(p)) ?? "python3";
}
const SCRIPT = () => path.join(process.cwd(), "scripts/tools/pdf_to_docx.py");

type Summary = { mode: "layout" | "text"; pages: number; total: number; ocrPages: number; scannedPages: number };

/** Ghi chú trả về cho người dùng: cách đã chuyển và giới hạn cần biết. */
export function describe(s: Summary) {
  const range = s.pages < s.total ? `${s.pages}/${s.total} trang` : `${s.pages} trang`;
  if (s.mode === "layout") {
    const scan = s.scannedPages ? ` ${s.scannedPages} trang là ảnh scan nên được giữ dạng ảnh — chọn "Chỉ văn bản" để nhận dạng chữ (OCR).` : "";
    return `Đã chuyển ${range}, giữ bố cục: đoạn văn, bảng, ảnh và định dạng chữ.${scan}`;
  }
  const ocr = s.ocrPages ? ` Nhận dạng chữ (OCR) ${s.ocrPages} trang scan — hãy rà lại chính tả, số liệu.` : "";
  return `Đã chuyển ${range} thành văn bản (tiêu đề, đoạn văn, danh sách).${ocr}`;
}

/** Khoảng trang "1-3, 5, 8-10" (kiểm tra định dạng; giới hạn số trang do script kiểm tra theo file thật). */
export function normalizePages(v: unknown) {
  const s = String(v ?? "").replace(/\s+/g, "");
  if (!s) return "";
  if (s.length > 200 || !/^\d+(-\d+)?(,\d+(-\d+)?)*$/.test(s)) throw new ToolError("Khoảng trang không hợp lệ. Ví dụ: 1-3, 5, 8-10.");
  return s;
}

/** PDF → Word (DOCX) bằng engine kd_pdf2docx (giữ bố cục) hoặc dòng chữ liên tục + OCR Tesseract cho bản scan. */
export async function pdfToDocx(input: Input, o: Options): Promise<Output> {
  assertPdf(input);
  const mode = MODES.has(String(o.mode)) ? String(o.mode) : "auto";
  const lang = LANGS.has(String(o.lang)) ? String(o.lang) : "vie+eng";
  const pages = normalizePages(o.pages);
  return withSlot(() =>
    withTempDir(async (dir) => {
      const inP = path.join(dir, "in.pdf");
      const outP = path.join(dir, "out.docx");
      await writeFile(inP, input.bytes);
      const args = [SCRIPT(), inP, outP, "--mode", mode, "--lang", lang, "--max-pages", String(num(MAX_PAGES, 100, 1, 1000)), "--ocr-max-pages", String(num(OCR_MAX_PAGES, 50, 1, 500))];
      if (pages) args.push("--pages", pages);
      let stdout = "";
      try {
        ({ stdout } = await run(pythonBin(), args, { cwd: dir, env: { PYTHONIOENCODING: "utf-8", OMP_THREAD_LIMIT: "1" }, timeoutMs: 600_000 }));
      } catch (e) {
        const stderr = String((e as { stderr?: string }).stderr ?? "");
        const user = /USER_ERROR: (.+)/.exec(stderr);
        if (user) throw new ToolError(user[1].trim());
        if ((e as { code?: number }).code === 4) throw new ToolError("Máy chủ chưa cài thư viện chuyển PDF sang Word (PyMuPDF, python-docx).", 501);
        throw e;
      }
      const line = stdout.trim().split("\n").pop() ?? "{}";
      const summary = JSON.parse(line) as Summary;
      const bytes = await readFile(outP);
      if (bytes.length < 100 || bytes.subarray(0, 2).toString() !== "PK") throw new Error("pdf_to_docx.py không tạo được file DOCX hợp lệ");
      return { name: `${base(input.name)}.docx`, bytes, type: DOCX, note: describe(summary) };
    }),
  );
}
