"use client";

import * as React from "react";

import { baseName, pdfBlob } from "../lib/files";
import { canvasBytes, hasAlpha, imageToCanvas } from "../lib/images";
import { MM, PAPER, pdfLib, savePdf } from "../lib/pdf";
import { Dropzone, FileList, NumberInput, Opt, Results, RunBar, Segmented, SelectInput, TextInput, ToolLayout, useRunner } from "../ui/kit";
import type { ToolProps } from "./types";

type Size = "fit" | "A4" | "Letter" | "A3" | "A5";
type Orient = "auto" | "portrait" | "landscape";

export default function ImagesToPdfTool({ preset }: ToolProps) {
  const accept = (preset.accept as string) ?? ".jpg,.jpeg,.png,.webp,.gif,.bmp,.svg,.avif";
  const [files, setFiles] = React.useState<File[]>([]);
  const [size, setSize] = React.useState<Size>("A4");
  const [orient, setOrient] = React.useState<Orient>("auto");
  const [margin, setMargin] = React.useState(10);
  const [quality, setQuality] = React.useState<"high" | "medium">("high");
  const [name, setName] = React.useState("");
  const { state, run, reset } = useRunner();

  const convert = () =>
    run(async (progress) => {
      const { PDFDocument } = await pdfLib();
      const doc = await PDFDocument.create();
      for (let i = 0; i < files.length; i++) {
        progress(`Đang thêm ảnh ${i + 1}/${files.length}…`);
        const canvas = await imageToCanvas(files[i], { maxSide: quality === "high" ? 4000 : 2000 });
        const alpha = hasAlpha(canvas);
        const img = alpha ? await doc.embedPng(await canvasBytes(canvas, "image/png")) : await doc.embedJpg(await canvasBytes(canvas, "image/jpeg", quality === "high" ? 0.92 : 0.78));
        const iw = canvas.width;
        const ih = canvas.height;
        if (size === "fit") {
          // Khổ trang theo ảnh: 1px = 0,75pt (96 dpi).
          const m = margin * MM;
          const w = iw * 0.75;
          const h = ih * 0.75;
          const page = doc.addPage([w + 2 * m, h + 2 * m]);
          page.drawImage(img, { x: m, y: m, width: w, height: h });
        } else {
          let [pw, ph] = PAPER[size];
          const landscape = orient === "landscape" || (orient === "auto" && iw > ih);
          if (landscape) [pw, ph] = [ph, pw];
          const page = doc.addPage([pw, ph]);
          const m = margin * MM;
          const r = Math.min((pw - 2 * m) / iw, (ph - 2 * m) / ih);
          const w = iw * r;
          const h = ih * r;
          page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
        }
      }
      const bytes = await savePdf(doc);
      return [{ name: `${(name.trim() || (files.length === 1 ? baseName(files[0].name) : "hinh-anh")).replace(/\.pdf$/i, "")}.pdf`, blob: pdfBlob(bytes) }];
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <Dropzone accept={accept} multiple capture={preset.capture === true} compact={files.length > 0} onFiles={(f) => setFiles((x) => [...x, ...f])} label={files.length ? (preset.capture ? "Chụp thêm trang" : "Thêm ảnh") : preset.capture ? "Chụp trang tài liệu" : "Chọn ảnh hoặc kéo thả vào đây"} />
          {files.length > 0 && <FileList files={files} onChange={setFiles} reorderable />}
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          <Opt label="Khổ trang" htmlFor="i2p-size">
            <SelectInput
              id="i2p-size"
              value={size}
              onChange={setSize}
              options={[
                { value: "A4", label: "A4" },
                { value: "Letter", label: "Letter" },
                { value: "A3", label: "A3" },
                { value: "A5", label: "A5" },
                { value: "fit", label: "Vừa khít theo ảnh" },
              ]}
            />
          </Opt>
          {size !== "fit" && (
            <Opt label="Hướng trang">
              <Segmented label="Hướng trang" value={orient} onChange={setOrient} options={[{ value: "auto", label: "Tự động" }, { value: "portrait", label: "Dọc" }, { value: "landscape", label: "Ngang" }]} />
            </Opt>
          )}
          <Opt label="Lề" htmlFor="i2p-margin">
            <NumberInput id="i2p-margin" value={margin} onChange={setMargin} min={0} max={50} suffix="mm" />
          </Opt>
          <Opt label="Chất lượng ảnh">
            <Segmented label="Chất lượng ảnh" value={quality} onChange={setQuality} options={[{ value: "high", label: "Cao" }, { value: "medium", label: "Vừa (file nhẹ hơn)" }]} />
          </Opt>
          <Opt label="Tên file kết quả" htmlFor="i2p-name">
            <TextInput id="i2p-name" value={name} onChange={setName} placeholder="hinh-anh" />
          </Opt>
          <RunBar state={state} onRun={convert} label="Tạo PDF" disabled={files.length === 0} />
        </>
      }
    />
  );
}
