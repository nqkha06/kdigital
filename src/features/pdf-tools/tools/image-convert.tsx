"use client";

import * as React from "react";

import { baseName, extOf, type OutputFile } from "../lib/files";
import { hasAlpha, imageToCanvas } from "../lib/images";
import { canvasToBlob } from "../lib/pdfjs";
import { ColorInput, Dropzone, FileList, NumberInput, Opt, Range, Results, RunBar, Segmented, ToolLayout, useRunner } from "../ui/kit";
import type { ToolProps } from "./types";

type Fmt = "keep" | "jpg" | "png" | "webp";
const mime = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

export default function ImageConvertTool({ preset }: ToolProps) {
  const compress = preset.mode === "compress";
  const accept = (preset.accept as string) ?? ".jpg,.jpeg,.png,.webp,.gif,.bmp,.svg,.avif";
  const [files, setFiles] = React.useState<File[]>([]);
  const [fmt, setFmt] = React.useState<Fmt>((preset.to as Fmt) ?? "keep");
  const [quality, setQuality] = React.useState(compress ? 75 : 90);
  const [maxSide, setMaxSide] = React.useState(compress ? 2000 : 0);
  const [scale, setScale] = React.useState(2);
  const [bg, setBg] = React.useState("#ffffff");
  const { state, run, reset } = useRunner();
  const svgInput = files.some((f) => extOf(f.name) === "svg");
  const original = files.reduce((s, f) => s + f.size, 0);

  const convert = () =>
    run(async (progress) => {
      const outputs: OutputFile[] = [];
      for (let i = 0; i < files.length; i++) {
        progress(`Đang xử lý ảnh ${i + 1}/${files.length}…`);
        const f = files[i];
        const srcExt = extOf(f.name);
        let target: "jpg" | "png" | "webp" = fmt === "keep" ? (srcExt === "png" ? "png" : srcExt === "webp" ? "webp" : "jpg") : fmt;
        const canvas = await imageToCanvas(f, { maxSide: maxSide > 0 ? maxSide : undefined, svgScale: scale });
        if (target === "jpg" && hasAlpha(canvas)) {
          // JPG không có nền trong suốt: phủ màu nền đã chọn.
          const c2 = document.createElement("canvas");
          c2.width = canvas.width;
          c2.height = canvas.height;
          const ctx = c2.getContext("2d")!;
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, c2.width, c2.height);
          ctx.drawImage(canvas, 0, 0);
          canvas.getContext("2d")!.drawImage(c2, 0, 0);
        }
        let blob = await canvasToBlob(canvas, mime[target], target === "png" ? undefined : quality / 100);
        // Nén: nếu kết quả to hơn ảnh gốc cùng định dạng thì giữ ảnh gốc.
        if (compress && fmt === "keep" && blob.size >= f.size && srcExt !== "svg") {
          blob = f;
          target = (srcExt === "jpeg" ? "jpg" : srcExt) as typeof target;
        }
        outputs.push({ name: `${baseName(f.name)}.${target}`, blob });
      }
      const total = outputs.reduce((s, o) => s + o.blob.size, 0);
      return { outputs, note: compress && files.length > 1 ? `Tổng: ${(original / 1024 / 1024).toFixed(2)} MB → ${(total / 1024 / 1024).toFixed(2)} MB` : undefined };
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <Dropzone accept={accept} multiple compact={files.length > 0} onFiles={(f) => setFiles((x) => [...x, ...f])} label={files.length ? "Thêm ảnh" : "Chọn ảnh hoặc kéo thả vào đây"} />
          {files.length > 0 && <FileList files={files} onChange={setFiles} />}
          <Results state={state} onReset={reset} original={files.length === 1 ? original : undefined} />
        </div>
      }
      side={
        <>
          <Opt label="Định dạng đầu ra">
            <Segmented
              label="Định dạng đầu ra"
              value={fmt}
              onChange={setFmt}
              options={[...(compress ? [{ value: "keep" as Fmt, label: "Giữ nguyên" }] : []), { value: "jpg", label: "JPG" }, { value: "png", label: "PNG" }, { value: "webp", label: "WEBP" }]}
            />
          </Opt>
          {fmt !== "png" && (
            <Opt label="Chất lượng" htmlFor="ic-q" hint="70–80% thường giảm nhiều dung lượng mà mắt khó nhận ra khác biệt.">
              <Range id="ic-q" value={quality} onChange={setQuality} min={20} max={100} format={(v) => `${v}%`} />
            </Opt>
          )}
          <Opt label="Cạnh dài tối đa" htmlFor="ic-max" hint="0 = giữ kích thước gốc.">
            <NumberInput id="ic-max" value={maxSide} onChange={setMaxSide} min={0} step={100} suffix="px" />
          </Opt>
          {svgInput && (
            <Opt label="Tỉ lệ cho SVG" htmlFor="ic-scale" hint="SVG không có kích thước điểm ảnh cố định; 2× cho ảnh nét trên màn hình độ phân giải cao.">
              <NumberInput id="ic-scale" value={scale} onChange={setScale} min={0.5} max={8} step={0.5} suffix="×" />
            </Opt>
          )}
          {(fmt === "jpg" || fmt === "keep") && (
            <Opt label="Màu nền (cho vùng trong suốt)" htmlFor="ic-bg">
              <ColorInput id="ic-bg" value={bg} onChange={setBg} />
            </Opt>
          )}
          <RunBar state={state} onRun={convert} label={compress ? "Nén ảnh" : "Chuyển đổi"} disabled={files.length === 0} />
        </>
      }
    />
  );
}
