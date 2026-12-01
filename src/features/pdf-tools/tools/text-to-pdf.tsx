"use client";

import * as React from "react";

import { Textarea } from "@/components/ui/form-controls";
import { pdfBlob } from "../lib/files";
import { embedFont, MM, PAPER, pdfLib, savePdf, type FontFamily } from "../lib/pdf";
import { NumberInput, Opt, Results, RunBar, Segmented, SelectInput, TextInput, ToolLayout, useRunner } from "../ui/kit";

export default function TextToPdfTool() {
  const [text, setText] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [font, setFont] = React.useState<FontFamily>("serif");
  const [size, setSize] = React.useState(12);
  const [lineHeight, setLineHeight] = React.useState(1.5);
  const [paper, setPaper] = React.useState("A4");
  const [orient, setOrient] = React.useState<"portrait" | "landscape">("portrait");
  const [margin, setMargin] = React.useState(20);
  const { state, run, reset } = useRunner();

  const make = () =>
    run(async () => {
      const { PDFDocument, rgb } = await pdfLib();
      const doc = await PDFDocument.create();
      const f = await embedFont(doc, font);
      const fb = title.trim() ? await embedFont(doc, "sans-bold") : f;
      let [pw, ph] = PAPER[paper];
      if (orient === "landscape") [pw, ph] = [ph, pw];
      const m = margin * MM;
      const maxW = pw - 2 * m;
      const lh = size * lineHeight;
      let page = doc.addPage([pw, ph]);
      let y = ph - m - size;
      const newPage = () => {
        page = doc.addPage([pw, ph]);
        y = ph - m - size;
      };
      const color = rgb(0.1, 0.1, 0.12);
      if (title.trim()) {
        const ts = size * 1.6;
        for (const line of wrap(title.trim(), fb, ts, maxW)) {
          page.drawText(line, { x: m, y: y - (ts - size), size: ts, font: fb, color });
          y -= ts * 1.3;
        }
        y -= lh * 0.6;
        doc.setTitle(title.trim());
      }
      for (const para of text.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n")) {
        const lines = para ? wrap(para, f, size, maxW) : [""];
        for (const line of lines) {
          if (y < m) newPage();
          if (line) page.drawText(line, { x: m, y, size, font: f, color });
          y -= lh;
        }
      }
      return [{ name: `${(title.trim() || "van-ban").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "van-ban"}.pdf`, blob: pdfBlob(await savePdf(doc)) }];
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="t2p-text" className="text-sm font-medium text-heading">
              Nội dung
            </label>
            <label className="cursor-pointer text-sm font-medium text-primary hover:underline">
              Mở file .txt
              <input
                type="file"
                accept=".txt,.md,.csv,text/plain"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) setText(await file.text());
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <Textarea id="t2p-text" value={text} onChange={(e) => setText(e.target.value)} className="min-h-[26rem] font-[inherit]" placeholder="Gõ hoặc dán văn bản vào đây. Tiếng Việt có dấu được giữ nguyên." />
          <p className="text-xs text-muted-foreground">{text.length.toLocaleString("vi-VN")} ký tự</p>
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          <Opt label="Tiêu đề" htmlFor="t2p-title">
            <TextInput id="t2p-title" value={title} onChange={setTitle} placeholder="Không bắt buộc" />
          </Opt>
          <div className="grid grid-cols-2 gap-3">
            <Opt label="Font" htmlFor="t2p-font">
              <SelectInput id="t2p-font" value={font} onChange={setFont} options={[{ value: "serif", label: "Serif" }, { value: "sans", label: "Sans" }, { value: "mono", label: "Mono" }]} />
            </Opt>
            <Opt label="Cỡ chữ" htmlFor="t2p-size">
              <NumberInput id="t2p-size" value={size} onChange={setSize} min={6} max={36} suffix="pt" />
            </Opt>
            <Opt label="Giãn dòng" htmlFor="t2p-lh">
              <NumberInput id="t2p-lh" value={lineHeight} onChange={setLineHeight} min={1} max={3} step={0.1} />
            </Opt>
            <Opt label="Lề" htmlFor="t2p-m">
              <NumberInput id="t2p-m" value={margin} onChange={setMargin} min={5} max={60} suffix="mm" />
            </Opt>
            <Opt label="Khổ giấy" htmlFor="t2p-paper">
              <SelectInput id="t2p-paper" value={paper} onChange={setPaper} options={Object.keys(PAPER).map((k) => ({ value: k, label: k }))} />
            </Opt>
          </div>
          <Opt label="Hướng">
            <Segmented label="Hướng" value={orient} onChange={setOrient} options={[{ value: "portrait", label: "Dọc" }, { value: "landscape", label: "Ngang" }]} />
          </Opt>
          <RunBar state={state} onRun={make} label="Tạo PDF" disabled={!text.trim() && !title.trim()} />
        </>
      }
    />
  );
}

/** Ngắt dòng theo độ rộng thực của chữ. Từ quá dài bị cắt theo ký tự. */
function wrap(text: string, font: { widthOfTextAtSize: (t: string, s: number) => number }, size: number, maxW: number) {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/(\s+)/)) {
    const tryLine = line + word;
    if (font.widthOfTextAtSize(tryLine.trimEnd(), size) <= maxW) {
      line = tryLine;
      continue;
    }
    if (line.trim()) out.push(line.trimEnd());
    line = word.trimStart();
    while (font.widthOfTextAtSize(line, size) > maxW) {
      let cut = line.length - 1;
      while (cut > 1 && font.widthOfTextAtSize(line.slice(0, cut), size) > maxW) cut--;
      out.push(line.slice(0, cut));
      line = line.slice(cut);
    }
  }
  if (line.trim() || out.length === 0) out.push(line.trimEnd());
  return out;
}
