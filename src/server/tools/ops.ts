import "server-only";

import { readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import { argFile, run, ToolError, withSlot, withTempDir } from "./engine";
import { ops2 } from "./ops2";
import { pdfToDocx } from "./pdf-to-word";
import { assertPdf, base, bool, ext, gsPdf, num, PDF, type Input, type Options, type Output } from "./shared";

export type { Input, Output } from "./shared";

/* ---------------------------------------------------------------- Ghostscript */

export async function compress(input: Input, o: Options): Promise<Output> {
  assertPdf(input);
  const level = String(o.level ?? "medium");
  const dpi = level === "custom" ? num(o.dpi, 150, 36, 600) : level === "strong" ? 72 : level === "light" ? 220 : 144;
  const quality = level === "custom" ? num(o.quality, 75, 10, 100) : level === "strong" ? 45 : level === "light" ? 85 : 70;
  return withSlot(() =>
    withTempDir(async (dir) => {
      const inP = path.join(dir, "in.pdf");
      const outP = path.join(dir, "out.pdf");
      await writeFile(inP, input.bytes);
      // QFactor ~ ánh xạ từ "chất lượng %" sang tham số DCT của Ghostscript.
      const q = (1 - quality / 100) * 1.5 + 0.05;
      const dict = `<< /QFactor ${q.toFixed(2)} /Blend 1 /HSamples [2 1 1 2] /VSamples [2 1 1 2] >>`;
      const extra = [
        "-dDetectDuplicateImages=true",
        "-dCompressFonts=true",
        "-dSubsetFonts=true",
        "-dDownsampleColorImages=true",
        "-dDownsampleGrayImages=true",
        "-dDownsampleMonoImages=true",
        "-dColorImageDownsampleType=/Bicubic",
        "-dGrayImageDownsampleType=/Bicubic",
        `-dColorImageResolution=${dpi}`,
        `-dGrayImageResolution=${dpi}`,
        `-dMonoImageResolution=${Math.max(dpi * 2, 150)}`,
        "-dColorImageDownsampleThreshold=1.1",
        "-dGrayImageDownsampleThreshold=1.1",
        "-dAutoFilterColorImages=false",
        "-dAutoFilterGrayImages=false",
        "-dColorImageFilter=/DCTEncode",
        "-dGrayImageFilter=/DCTEncode",
        ...(bool(o.grayscale) ? ["-sColorConversionStrategy=Gray", "-dProcessColorModel=/DeviceGray"] : []),
        "-c",
        `<< /ColorACSImageDict ${dict} /GrayACSImageDict ${dict} /ColorImageDict ${dict} /GrayImageDict ${dict} >> setdistillerparams`,
        "-f",
      ];
      await gsPdf(dir, inP, outP, extra).catch(() => {
        throw new ToolError("Không nén được file này. File có thể hỏng hoặc có mật khẩu.");
      });
      let out: Buffer = await readFile(outP);
      let note: string | undefined;
      {
        const lin = path.join(dir, "lin.pdf");
        await run("qpdf", ["--linearize", "--object-streams=generate", "--compress-streams=y", outP, lin], { cwd: dir, okCodes: [3] }).then(async () => (out = await readFile(lin))).catch(() => {});
      }
      if (out.length >= input.bytes.length) {
        out = input.bytes;
        note = "File đã được tối ưu sẵn, nén thêm không nhỏ hơn nên giữ nguyên bản gốc.";
      }
      return { name: `${base(input.name)}-da-nen.pdf`, bytes: out, type: PDF, note };
    }),
  );
}

export async function grayscale(input: Input): Promise<Output> {
  assertPdf(input);
  return withSlot(() =>
    withTempDir(async (dir) => {
      const inP = path.join(dir, "in.pdf");
      const outP = path.join(dir, "out.pdf");
      await writeFile(inP, input.bytes);
      await gsPdf(dir, inP, outP, ["-sColorConversionStrategy=Gray", "-dProcessColorModel=/DeviceGray", "-dOverrideICC=true"]).catch(() => {
        throw new ToolError("Không chuyển được file này sang thang xám.");
      });
      return { name: `${base(input.name)}-thang-xam.pdf`, bytes: await readFile(outP), type: PDF };
    }),
  );
}

/* ---------------------------------------------------------------- qpdf */

export async function linearize(input: Input): Promise<Output> {
  assertPdf(input);
  return withTempDir(async (dir) => {
    const inP = path.join(dir, "in.pdf");
    const outP = path.join(dir, "out.pdf");
    await writeFile(inP, input.bytes);
    await run("qpdf", ["--linearize", "--object-streams=generate", inP, outP], { cwd: dir, okCodes: [3] }).catch(() => {
      throw new ToolError("Không tối ưu được file. File có thể hỏng hoặc có mật khẩu.");
    });
    return { name: `${base(input.name)}-web.pdf`, bytes: await readFile(outP), type: PDF };
  });
}

export async function repair(input: Input): Promise<Output> {
  return withSlot(() =>
    withTempDir(async (dir) => {
      const inP = path.join(dir, "in.pdf");
      const outP = path.join(dir, "out.pdf");
      await writeFile(inP, input.bytes);
      let note = "Đã dựng lại bảng tham chiếu và cấu trúc file.";
      try {
        // qpdf tự sửa xref hỏng; mã 3 = có cảnh báo nhưng vẫn ghi được.
        await run("qpdf", [inP, outP], { cwd: dir, okCodes: [3] });
      } catch {
        try {
          await run("gs", ["-q", "-dNOPAUSE", "-dBATCH", "-dSAFER", "-sDEVICE=pdfwrite", "-dPDFSTOPONERROR=false", `-sOutputFile=${outP}`, inP], { cwd: dir });
          note = "Đã dựng lại file bằng cách vẽ lại từng trang. Một số phần hỏng nặng có thể bị mất.";
        } catch {
          throw new ToolError("Không khôi phục được file này. Phần lớn dữ liệu đã hỏng.");
        }
      }
      return { name: `${base(input.name)}-da-sua.pdf`, bytes: await readFile(outP), type: PDF, note };
    }),
  );
}

export async function protect(input: Input, o: Options): Promise<Output> {
  assertPdf(input);
  const user = String(o.userPassword ?? "");
  let owner = String(o.ownerPassword ?? "");
  const allow = (k: string) => (bool(o[k]) ? "y" : "n");
  const restricted = ["print", "copy", "modify", "annotate", "form", "assemble"].some((k) => !bool(o[k]));
  if (!user && !restricted) throw new ToolError("Hãy đặt mật khẩu mở file hoặc bỏ chọn ít nhất một quyền.");
  if (user.length > 127 || owner.length > 127) throw new ToolError("Mật khẩu tối đa 127 ký tự.");
  // Không nhập mật khẩu chủ sở hữu: tạo ngẫu nhiên để không ai gỡ được giới hạn.
  if (!owner) owner = crypto.randomUUID() + crypto.randomUUID();
  return withTempDir(async (dir) => {
    const inP = path.join(dir, "in.pdf");
    const outP = path.join(dir, "out.pdf");
    await writeFile(inP, input.bytes);
    const args = [
      "--encrypt",
      user,
      owner,
      "256",
      `--print=${bool(o.print) ? "full" : "none"}`,
      `--extract=${allow("copy")}`,
      `--modify=${bool(o.modify) ? "all" : "none"}`,
      `--annotate=${allow("annotate")}`,
      `--form=${allow("form")}`,
      `--assemble=${allow("assemble")}`,
      "--",
      inP,
      outP,
    ];
    await run("qpdf", [await argFile(dir, args)], { cwd: dir, okCodes: [3] }).catch((e: { code?: number }) => {
      throw new ToolError(e.code === 2 ? "File đã có mật khẩu. Hãy mở khoá trước rồi đặt mật khẩu mới." : "Không mã hoá được file.");
    });
    return { name: `${base(input.name)}-bao-ve.pdf`, bytes: await readFile(outP), type: PDF };
  });
}

export async function unlock(input: Input, o: Options): Promise<Output> {
  assertPdf(input);
  const pw = String(o.password ?? "");
  return withTempDir(async (dir) => {
    const inP = path.join(dir, "in.pdf");
    const outP = path.join(dir, "out.pdf");
    await writeFile(inP, input.bytes);
    await run("qpdf", [await argFile(dir, [`--password=${pw}`, "--decrypt", "--", inP, outP])], { cwd: dir, okCodes: [3] }).catch((e: { stderr?: string }) => {
      if (/invalid password/i.test(e.stderr ?? "")) throw new ToolError("Sai mật khẩu. Hãy kiểm tra lại (phân biệt chữ hoa, chữ thường).");
      throw new ToolError("Không mở khoá được file này.");
    });
    return { name: `${base(input.name)}-da-mo-khoa.pdf`, bytes: await readFile(outP), type: PDF };
  });
}

/* ---------------------------------------------------------------- LibreOffice */

export const OFFICE_EXT = ["doc", "docx", "odt", "rtf", "txt", "xls", "xlsx", "ods", "csv", "ppt", "pptx", "odp", "odg"];
const PS_EXT = ["ps", "eps"];

export async function toPdf(input: Input): Promise<Output> {
  const e = ext(input.name);
  if (PS_EXT.includes(e)) {
    return withSlot(() =>
      withTempDir(async (dir) => {
        const inP = path.join(dir, `in.${e}`);
        const outP = path.join(dir, "out.pdf");
        await writeFile(inP, input.bytes);
        await gsPdf(dir, inP, outP, e === "eps" ? ["-dEPSCrop"] : []).catch(() => {
          throw new ToolError("Không chuyển được file PostScript này.");
        });
        return { name: `${base(input.name)}.pdf`, bytes: await readFile(outP), type: PDF };
      }),
    );
  }
  if (!OFFICE_EXT.includes(e)) throw new ToolError(`Chưa hỗ trợ định dạng .${e || "?"}.`);
  return withSlot(() =>
    withTempDir(async (dir) => {
      const inP = path.join(dir, `input.${e}`);
      await writeFile(inP, input.bytes);
      // Mỗi lần chạy dùng hồ sơ LibreOffice riêng để chạy song song được.
      const profile = `file://${path.join(dir, "lo-profile")}`;
      await run("soffice", [`-env:UserInstallation=${profile}`, "--headless", "--norestore", "--nolockcheck", "--convert-to", "pdf", "--outdir", dir, inP], { cwd: dir }).catch(() => {
        throw new ToolError("Không chuyển được tài liệu. File có thể hỏng hoặc có mật khẩu.");
      });
      const out = (await readdir(dir)).find((f) => f.endsWith(".pdf"));
      if (!out || (await stat(path.join(dir, out))).size === 0) throw new ToolError("Không chuyển được tài liệu này sang PDF.");
      return { name: `${base(input.name)}.pdf`, bytes: await readFile(path.join(dir, out)), type: PDF };
    }),
  );
}

export const ops: Record<string, (input: Input, o: Options) => Promise<Output>> = {
  ...ops2,
  compress,
  grayscale,
  linearize,
  repair,
  protect,
  unlock,
  "to-pdf": toPdf,
  "pdf-to-docx": pdfToDocx,
};
