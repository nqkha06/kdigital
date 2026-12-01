import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";

import JSZip from "jszip";
import { PDFDocument, StandardFonts } from "pdf-lib";

import { ToolError } from "@/server/tools/engine";
import { describe as describeResult, normalizePages, pdfToDocx } from "@/server/tools/pdf-to-word";

describe("PDF sang Word – kiểm tra tham số", () => {
  test("khoảng trang hợp lệ được chuẩn hoá, không hợp lệ bị từ chối", () => {
    assert.equal(normalizePages(" 1-3, 5 ,8-10 "), "1-3,5,8-10");
    assert.equal(normalizePages(""), "");
    for (const bad of ["a", "1-", "-2", "1;rm -rf", "1--2"]) assert.throws(() => normalizePages(bad), ToolError, bad);
  });

  test("ghi chú kết quả nêu đúng cách chuyển", () => {
    assert.match(describeResult({ mode: "layout", pages: 3, total: 3, ocrPages: 0, scannedPages: 0 }), /giữ bố cục/);
    assert.match(describeResult({ mode: "layout", pages: 2, total: 5, ocrPages: 0, scannedPages: 1 }), /2\/5 trang.*1 trang là ảnh scan/);
    assert.match(describeResult({ mode: "text", pages: 4, total: 4, ocrPages: 4, scannedPages: 4 }), /OCR\) 4 trang/);
  });
});

// Chạy thật khi máy có Python + PyMuPDF + python-docx (Docker, hoặc .venv-tools trên máy dev).
const python = [process.env.TOOLS_PYTHON, "/opt/pdf2docx/bin/python3", path.join(process.cwd(), ".venv-tools/bin/python3"), "python3"].find((p) => p && (p === "python3" || existsSync(p)))!;
const hasDeps = spawnSync(python, ["-c", "import pymupdf, docx"], { stdio: "ignore" }).status === 0;

describe("PDF sang Word – chuyển đổi thật", { skip: hasDeps ? false : "chưa cài pymupdf + python-docx (xem README › /tools)" }, () => {
  async function samplePdf(pages: number) {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    for (let i = 1; i <= pages; i++) {
      const page = doc.addPage([595, 842]);
      page.drawText(`Chapter ${i}`, { x: 60, y: 760, size: 24, font: bold });
      page.drawText(`KDigital PDF to Word sample paragraph on page ${i}.`, { x: 60, y: 720, size: 11, font });
    }
    return Buffer.from(await doc.save());
  }
  const textOf = async (bytes: Buffer) => (await (await JSZip.loadAsync(bytes)).file("word/document.xml")!.async("string")).replace(/<[^>]+>/g, "");

  test("giữ bố cục: tạo DOCX chứa đủ chữ của các trang đã chọn", async () => {
    const out = await pdfToDocx({ name: "Báo cáo.pdf", bytes: await samplePdf(3) }, { mode: "layout", pages: "1,3" });
    assert.equal(out.name, "Báo cáo.docx");
    assert.equal(out.bytes.subarray(0, 2).toString(), "PK");
    const text = await textOf(out.bytes);
    assert.ok(text.includes("Chapter 1") && text.includes("Chapter 3") && !text.includes("Chapter 2"), text.slice(0, 300));
    assert.match(out.note ?? "", /2\/3 trang/);
  });

  test("văn bản liền mạch: tiêu đề thành Heading", async () => {
    const out = await pdfToDocx({ name: "a.pdf", bytes: await samplePdf(1) }, { mode: "text" });
    const xml = await (await JSZip.loadAsync(out.bytes)).file("word/document.xml")!.async("string");
    assert.match(xml, /Heading/);
    assert.ok((await textOf(out.bytes)).includes("sample paragraph on page 1"));
  });

  test("trang vượt quá số trang của file báo lỗi tiếng Việt", async () => {
    await assert.rejects(pdfToDocx({ name: "a.pdf", bytes: await samplePdf(2) }, { pages: "5" }), (e: unknown) => e instanceof ToolError && /chỉ có 2 trang/.test(e.message));
  });

  test("file không phải PDF bị từ chối", async () => {
    await assert.rejects(pdfToDocx({ name: "x.pdf", bytes: Buffer.from("hello") }, {}), ToolError);
  });
});
