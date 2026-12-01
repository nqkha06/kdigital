import "server-only";

import { existsSync, readdirSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { degrees, PDFDocument } from "pdf-lib";

import { run, ToolError, withSlot, withTempDir } from "./engine";
import { assertPdf, base, bool, ext, num, PDF, type Input, type Options, type Output } from "./shared";

const pageFiles = async (dir: string, prefix: string, extName: string) =>
  (await readdir(dir)).filter((f) => f.startsWith(prefix) && f.endsWith(extName)).sort();

/* ---------------------------------------------------------------- OCR */

const OCR_LANGS = new Set(["vie", "eng", "vie+eng"]);
const OCR_MAX_PAGES = Number(process.env.TOOLS_OCR_MAX_PAGES ?? 50);

/**
 * Nhận dạng chữ: render từng trang 300 DPI → Tesseract tạo PDF chỉ có lớp chữ vô hình
 * → đặt lớp chữ đè lên đúng trang gốc. Nội dung gốc (ảnh, vector) giữ nguyên chất lượng.
 */
async function ocr(input: Input, o: Options): Promise<Output> {
  assertPdf(input);
  const lang = OCR_LANGS.has(String(o.lang)) ? String(o.lang) : "vie+eng";
  let src: PDFDocument;
  try {
    src = await PDFDocument.load(input.bytes, { updateMetadata: false });
  } catch {
    throw new ToolError("Không đọc được PDF. File có thể hỏng hoặc có mật khẩu.");
  }
  const count = src.getPageCount();
  if (count > OCR_MAX_PAGES) throw new ToolError(`OCR hỗ trợ tối đa ${OCR_MAX_PAGES} trang mỗi lần. Hãy tách file trước.`);
  return withSlot(() =>
    withTempDir(async (dir) => {
      const inP = path.join(dir, "in.pdf");
      await writeFile(inP, input.bytes);
      const dpi = 300;
      // Ghostscript render theo hướng hiển thị (đã áp /Rotate), cắt theo CropBox.
      await run("gs", ["-q", "-dNOPAUSE", "-dBATCH", "-dSAFER", "-dUseCropBox", "-sDEVICE=pnggray", `-r${dpi}`, `-sOutputFile=${path.join(dir, "p-%04d.png")}`, inP], { cwd: dir, timeoutMs: 600_000 });
      const pngs = await pageFiles(dir, "p-", ".png");
      // Bỏ qua trang đã có lớp chữ (PDF xuất từ Word…) để không bị chữ trùng lặp.
      const targets: number[] = [];
      for (let i = 0; i < pngs.length; i++) {
        if (bool(o.skipText ?? true)) {
          const t = await run("pdftotext", ["-f", String(i + 1), "-l", String(i + 1), inP, "-"], { cwd: dir }).catch(() => ({ stdout: "" }));
          if (t.stdout.replace(/\s+/g, "").length > 20) continue;
        }
        targets.push(i);
      }
      if (targets.length === 0) throw new ToolError("Mọi trang đều đã có lớp chữ, không cần OCR. Bỏ chọn \"Bỏ qua trang đã có chữ\" nếu vẫn muốn nhận dạng lại.");
      await writeFile(path.join(dir, "list.txt"), targets.map((i) => path.join(dir, pngs[i])).join("\n"));
      await run("tesseract", [path.join(dir, "list.txt"), path.join(dir, "text"), "-l", lang, "--dpi", String(dpi), "-c", "textonly_pdf=1", "pdf"], {
        cwd: dir,
        env: { OMP_THREAD_LIMIT: "1" },
        timeoutMs: 900_000,
      }).catch(() => {
        throw new ToolError("Nhận dạng chữ thất bại. Thử lại với file khác hoặc ít trang hơn.");
      });
      const textDoc = await PDFDocument.load(await readFile(path.join(dir, "text.pdf")));
      const embedded = await src.embedPages(textDoc.getPages());
      targets.forEach((pageIndex, k) => {
        const page = src.getPage(pageIndex);
        const emb = embedded[k];
        if (!emb) return;
        const box = page.getCropBox();
        const r = ((page.getRotation().angle % 360) + 360) % 360;
        const vw = r === 90 || r === 270 ? box.height : box.width;
        const vh = r === 90 || r === 270 ? box.width : box.height;
        // Góc dưới-trái của trang hiển thị trong toạ độ thật (xem features/pdf-tools/lib/place.ts).
        const origin =
          r === 90 ? { x: box.x + box.width, y: box.y } : r === 180 ? { x: box.x + box.width, y: box.y + box.height } : r === 270 ? { x: box.x, y: box.y + box.height } : { x: box.x, y: box.y };
        page.drawPage(emb, { x: origin.x, y: origin.y, width: vw, height: vh, rotate: degrees(r) });
      });
      const bytes = Buffer.from(await src.save({ useObjectStreams: true }));
      return { name: `${base(input.name)}-ocr.pdf`, bytes, type: PDF, note: `Đã nhận dạng chữ ${targets.length}/${count} trang${targets.length < count ? " (các trang còn lại đã có chữ sẵn)" : ""} (${lang === "vie+eng" ? "tiếng Việt + tiếng Anh" : lang === "vie" ? "tiếng Việt" : "tiếng Anh"}).` };
    }),
  );
}

/* ---------------------------------------------------------------- PDF/A */

function findGsResource(rel: string) {
  for (const root of ["/usr/share/ghostscript", "/usr/local/share/ghostscript", "/opt/homebrew/share/ghostscript", "/usr/local/opt/ghostscript/share/ghostscript"]) {
    if (!existsSync(/*turbopackIgnore: true*/ root)) continue;
    const versions = readdirSync(/*turbopackIgnore: true*/ root);
    for (const v of versions.sort().reverse()) {
      const p = path.join(/*turbopackIgnore: true*/ root, v, rel);
      if (existsSync(/*turbopackIgnore: true*/ p)) return p;
    }
  }
  return null;
}

async function pdfa(input: Input, o: Options): Promise<Output> {
  assertPdf(input);
  const level = ["1", "2", "3"].includes(String(o.level)) ? String(o.level) : "2";
  const icc = findGsResource("iccprofiles/srgb.icc") ?? findGsResource("iccprofiles/default_rgb.icc");
  const def = findGsResource("lib/PDFA_def.ps");
  if (!icc || !def) throw new ToolError("Máy chủ thiếu hồ sơ màu cho PDF/A.", 501);
  return withSlot(() =>
    withTempDir(async (dir) => {
      const inP = path.join(dir, "in.pdf");
      const outP = path.join(dir, "out.pdf");
      await writeFile(inP, input.bytes);
      const defP = path.join(dir, "PDFA_def.ps");
      const defSrc = (await readFile(/*turbopackIgnore: true*/ def, "utf8")).replace(/\/ICCProfile\s*\([^)]*\)/, `/ICCProfile (${icc})`);
      await writeFile(defP, defSrc);
      await run(
        "gs",
        [
          "-q", "-dNOPAUSE", "-dBATCH", "-dSAFER", `--permit-file-read=${path.dirname(icc)}/`,
          `-dPDFA=${level}`, "-dPDFACompatibilityPolicy=1", "-dNOOUTERSAVE",
          "-sColorConversionStrategy=RGB", "-sProcessColorModel=DeviceRGB", "-sDEVICE=pdfwrite",
          `-sOutputFile=${outP}`, defP, inP,
        ],
        { cwd: dir },
      ).catch(() => {
        throw new ToolError("Không chuyển được sang PDF/A. File có thể hỏng hoặc có mật khẩu.");
      });
      return { name: `${base(input.name)}-pdfa-${level}b.pdf`, bytes: await readFile(outP), type: PDF, note: `Đã tạo PDF/A-${level}b. Nên kiểm tra lại bằng công cụ xác minh (ví dụ veraPDF) nếu nộp cho cơ quan yêu cầu chuẩn này.` };
    }),
  );
}

/* ---------------------------------------------------------------- PDF → TIFF / SVG */

async function pdfToTiff(input: Input, o: Options): Promise<Output> {
  assertPdf(input);
  const mode = String(o.color ?? "color");
  const device = mode === "gray" ? "tiffgray" : mode === "bw" ? "tiffg4" : "tiff24nc";
  const dpi = num(o.dpi, 200, 72, 600);
  return withSlot(() =>
    withTempDir(async (dir) => {
      const inP = path.join(dir, "in.pdf");
      const outP = path.join(dir, "out.tif");
      await writeFile(inP, input.bytes);
      await run("gs", ["-q", "-dNOPAUSE", "-dBATCH", "-dSAFER", "-dUseCropBox", `-sDEVICE=${device}`, ...(device === "tiffg4" ? [] : ["-sCompression=lzw"]), `-r${dpi}`, `-sOutputFile=${outP}`, inP], { cwd: dir, timeoutMs: 300_000 }).catch(() => {
        throw new ToolError("Không chuyển được PDF sang TIFF.");
      });
      return { name: `${base(input.name)}.tif`, bytes: await readFile(outP), type: "image/tiff" };
    }),
  );
}

async function pdfToSvg(input: Input, o: Options): Promise<Output> {
  assertPdf(input);
  return withSlot(() =>
    withTempDir(async (dir) => {
      const inP = path.join(dir, "in.pdf");
      await writeFile(inP, input.bytes);
      let count: number;
      try {
        count = (await PDFDocument.load(input.bytes, { updateMetadata: false })).getPageCount();
      } catch {
        throw new ToolError("Không đọc được PDF.");
      }
      const max = Math.min(count, 200);
      const pad = String(max).length;
      for (let i = 1; i <= max; i++) {
        await run("pdftocairo", ["-svg", "-f", String(i), "-l", String(i), inP, path.join(dir, `p-${String(i).padStart(pad, "0")}.svg`)], { cwd: dir }).catch(() => {
          throw new ToolError(`Không chuyển được trang ${i} sang SVG.`);
        });
      }
      const svgs = await pageFiles(dir, "p-", ".svg");
      if (svgs.length === 1 && !bool(o.zip)) return { name: `${base(input.name)}.svg`, bytes: await readFile(path.join(dir, svgs[0])), type: "image/svg+xml" };
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      for (const f of svgs) zip.file(`${base(input.name)}-trang-${f.slice(2)}`, await readFile(path.join(dir, f)));
      const bytes = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
      return { name: `${base(input.name)}-svg.zip`, bytes, type: "application/zip", note: count > max ? `Chỉ chuyển ${max}/${count} trang đầu.` : undefined };
    }),
  );
}

/* ---------------------------------------------------------------- HEIC / TIFF */

const IMG_IN = ["heic", "heif", "tif", "tiff", "avif"];

async function magick(args: string[], cwd: string) {
  // ImageMagick 7 dùng lệnh "magick", bản 6 (Debian) dùng "convert".
  try {
    return await run("magick", args, { cwd, timeoutMs: 180_000 });
  } catch (e) {
    if (e instanceof ToolError && e.status === 501) return run("convert", args, { cwd, timeoutMs: 180_000 });
    throw e;
  }
}

async function imageConvert(input: Input, o: Options): Promise<Output> {
  const e = ext(input.name);
  if (!IMG_IN.includes(e)) throw new ToolError(`Chưa hỗ trợ định dạng .${e || "?"}.`);
  const to = ["jpg", "png", "pdf"].includes(String(o.to)) ? String(o.to) : "jpg";
  const quality = num(o.quality, 90, 30, 100);
  return withSlot(() =>
    withTempDir(async (dir) => {
      const inP = path.join(dir, `in.${e}`);
      await writeFile(inP, input.bytes);
      const multi = e === "tif" || e === "tiff";
      const pageExt = to === "png" || (to === "pdf" && multi) ? "png" : "jpg";
      // TIFF có thể nhiều trang: xuất từng trang; HEIC/AVIF chỉ lấy ảnh chính.
      const src = multi ? inP : `${inP}[0]`;
      await magick([src, "-auto-orient", ...(pageExt === "jpg" ? ["-background", "white", "-alpha", "remove", "-quality", String(quality)] : []), path.join(dir, `p-%03d.${pageExt}`)], dir).catch((err) => {
        if (err instanceof ToolError) throw err;
        throw new ToolError(`Không đọc được ảnh ${input.name}.`);
      });
      const pages = await pageFiles(dir, "p-", `.${pageExt}`);
      if (pages.length === 0) throw new ToolError("Không đọc được ảnh.");
      if (to === "pdf") {
        const outP = path.join(dir, "out.pdf");
        const size = String(o.pageSize ?? "image");
        const sizeArgs = size === "A4" ? ["--pagesize", "A4", "--fit", "into", "--border", "10mm:10mm"] : [];
        await run("img2pdf", [...pages.map((f) => path.join(dir, f)), ...sizeArgs, "-o", outP], { cwd: dir }).catch(() => {
          throw new ToolError("Không tạo được PDF từ ảnh.");
        });
        return { name: `${base(input.name)}.pdf`, bytes: await readFile(outP), type: PDF, note: pages.length > 1 ? `${pages.length} trang` : undefined };
      }
      if (pages.length === 1) return { name: `${base(input.name)}.${to}`, bytes: await readFile(path.join(dir, pages[0])), type: to === "png" ? "image/png" : "image/jpeg" };
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      pages.forEach((f, i) => zip.file(`${base(input.name)}-${i + 1}.${to}`, readFile(path.join(dir, f))));
      return { name: `${base(input.name)}.zip`, bytes: await zip.generateAsync({ type: "nodebuffer" }), type: "application/zip" };
    }),
  );
}

export const ops2: Record<string, (input: Input, o: Options) => Promise<Output>> = {
  ocr,
  pdfa,
  "pdf-to-tiff": pdfToTiff,
  "pdf-to-svg": pdfToSvg,
  "image-convert": imageConvert,
};
