"use client";

import * as React from "react";

import { baseName, parseRanges, pdfBlob, readBytes, type OutputFile } from "../lib/files";
import { loadPdf, pdfLib, savePdf } from "../lib/pdf";
import { Check, Dropzone, FileList, NumberInput, Opt, Results, RunBar, Segmented, TextInput, ToolLayout, useRunner } from "../ui/kit";
import { usePdfjs } from "../ui/page-grid";

type Mode = "every" | "ranges" | "oddeven" | "size";

export default function SplitTool() {
  const [file, setFile] = React.useState<File | null>(null);
  const [bytes, setBytes] = React.useState<Uint8Array | null>(null);
  const [mode, setMode] = React.useState<Mode>("every");
  const [n, setN] = React.useState(1);
  const [ranges, setRanges] = React.useState("1-3, 4-");
  const [maxMb, setMaxMb] = React.useState(5);
  const [rtl, setRtl] = React.useState(false);
  const { doc } = usePdfjs(bytes);
  const { state, run, reset } = useRunner();

  const pick = async (f: File) => {
    setFile(f);
    setBytes(await readBytes(f));
    reset();
  };

  const split = () =>
    run(async (progress) => {
      if (!file) return [];
      const { PDFDocument } = await pdfLib();
      const src = await loadPdf(file);
      const total = src.getPageCount();
      let groups: number[][] = [];
      if (mode === "every") {
        const size = Math.max(1, Math.floor(n));
        for (let i = 0; i < total; i += size) groups.push(Array.from({ length: Math.min(size, total - i) }, (_, k) => i + k));
      } else if (mode === "ranges") groups = parseRanges(ranges, total);
      else if (mode === "oddeven") {
        groups = [src.getPageIndices().filter((i) => i % 2 === 0), src.getPageIndices().filter((i) => i % 2 === 1)].filter((g) => g.length);
      }
      if (rtl) groups = groups.map((g) => g.slice().reverse()).reverse();

      const base = baseName(file.name);
      const outputs: OutputFile[] = [];
      const make = async (idx: number[]) => {
        const out = await PDFDocument.create();
        (await out.copyPages(src, idx)).forEach((p) => out.addPage(p));
        return savePdf(out);
      };

      if (mode === "size") {
        // Gom trang tới khi chạm giới hạn dung lượng (ước lượng bằng cách lưu thử).
        const limit = maxMb * 1024 * 1024;
        let current: number[] = [];
        let last: Uint8Array | null = null;
        for (let i = 0; i < total; i++) {
          progress(`Đang xử lý trang ${i + 1}/${total}…`);
          const tryBytes = await make([...current, i]);
          if (tryBytes.length > limit && current.length > 0) {
            outputs.push({ name: `${base}-phan-${outputs.length + 1}.pdf`, blob: pdfBlob(last!) });
            current = [i];
            last = await make(current);
          } else {
            current.push(i);
            last = tryBytes;
          }
        }
        if (last) outputs.push({ name: `${base}-phan-${outputs.length + 1}.pdf`, blob: pdfBlob(last) });
        return outputs;
      }

      for (let g = 0; g < groups.length; g++) {
        progress(`Đang tạo file ${g + 1}/${groups.length}…`);
        const idx = groups[g];
        const label =
          mode === "oddeven" ? (idx[0] % 2 === 0 ? "trang-le" : "trang-chan") : idx.length === 1 ? `trang-${idx[0] + 1}` : `trang-${idx[0] + 1}-${idx[idx.length - 1] + 1}`;
        outputs.push({ name: `${base}-${label}.pdf`, blob: pdfBlob(await make(idx)) });
      }
      return outputs;
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          {!file ? <Dropzone accept=".pdf" onFiles={(f) => pick(f[0])} /> : <FileList files={[file]} onChange={() => { setFile(null); setBytes(null); reset(); }} renderExtra={() => doc && <p className="text-xs text-muted-foreground">{doc.numPages} trang</p>} />}
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          <Opt label="Cách tách">
            <Segmented
              label="Cách tách"
              value={mode}
              onChange={setMode}
              options={[
                { value: "every", label: "Mỗi N trang" },
                { value: "ranges", label: "Khoảng trang" },
                { value: "oddeven", label: "Chẵn / lẻ" },
                { value: "size", label: "Dung lượng" },
              ]}
            />
          </Opt>
          {mode === "every" && (
            <Opt label="Số trang mỗi file" htmlFor="split-n" hint="1 = mỗi trang thành một file.">
              <NumberInput id="split-n" value={n} onChange={setN} min={1} />
            </Opt>
          )}
          {mode === "ranges" && (
            <Opt label="Khoảng trang" htmlFor="split-r" hint="Mỗi khoảng thành một file. Ví dụ: 1-3, 5, 8- (8- là từ trang 8 tới cuối).">
              <TextInput id="split-r" value={ranges} onChange={setRanges} />
            </Opt>
          )}
          {mode === "size" && (
            <Opt label="Dung lượng tối đa mỗi file" htmlFor="split-mb">
              <NumberInput id="split-mb" value={maxMb} onChange={setMaxMb} min={0.1} step={0.5} suffix="MB" />
            </Opt>
          )}
          {mode !== "size" && <Check checked={rtl} onChange={setRtl} label="Phải sang trái" hint="Đảo thứ tự trang trong mỗi file và thứ tự các file." />}
          <RunBar state={state} onRun={split} label="Tách PDF" disabled={!file} />
        </>
      }
    />
  );
}
