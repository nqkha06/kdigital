"use client";

import { baseName, pdfBlob } from "../lib/files";
import { loadPdf, savePdf } from "../lib/pdf";
import { Results, RunBar, ToolLayout, useRunner } from "../ui/kit";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

export default function FlattenTool() {
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const apply = () =>
    run(async () => {
      if (!pdf.file) return [];
      const doc = await loadPdf(pdf.file);
      const form = doc.getForm();
      const n = form.getFields().length;
      if (n === 0) throw new Error("File không có ô biểu mẫu nào để làm phẳng.");
      form.flatten({ updateFieldAppearances: true });
      return { outputs: [{ name: `${baseName(pdf.file.name)}-phang.pdf`, blob: pdfBlob(await savePdf(doc)) }], note: `Đã làm phẳng ${n} ô biểu mẫu.` };
    });
  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <SinglePdfPicker {...pdf} />
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          <p className="text-sm text-muted-foreground">Giá trị trong các ô biểu mẫu được in thẳng vào trang; người nhận không sửa được nữa. Dùng trước khi gửi hợp đồng, đơn đã điền.</p>
          <RunBar state={state} onRun={apply} label="Làm phẳng PDF" disabled={!pdf.file} />
        </>
      }
    />
  );
}
