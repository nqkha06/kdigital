"use client";

import * as React from "react";
import Link from "next/link";
import type { PDFDocument } from "pdf-lib";

import { baseName, pdfBlob } from "../lib/files";
import { embedFont, loadPdf, pdfLib, savePdf } from "../lib/pdf";
import { Check, Opt, Results, RunBar, SelectInput, TextInput, ToolLayout, useRunner } from "../ui/kit";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

type Field =
  | { kind: "text"; name: string; value: string; multiline: boolean; readOnly: boolean }
  | { kind: "check"; name: string; value: boolean; readOnly: boolean }
  | { kind: "choice"; name: string; value: string; options: string[]; readOnly: boolean };

async function readFields(doc: PDFDocument): Promise<Field[]> {
  const { PDFTextField, PDFCheckBox, PDFDropdown, PDFRadioGroup, PDFOptionList } = await pdfLib();
  const out: Field[] = [];
  for (const f of doc.getForm().getFields()) {
    const name = f.getName();
    const readOnly = f.isReadOnly();
    if (f instanceof PDFTextField) out.push({ kind: "text", name, value: f.getText() ?? "", multiline: f.isMultiline(), readOnly });
    else if (f instanceof PDFCheckBox) out.push({ kind: "check", name, value: f.isChecked(), readOnly });
    else if (f instanceof PDFDropdown || f instanceof PDFOptionList) out.push({ kind: "choice", name, value: f.getSelected()[0] ?? "", options: f.getOptions(), readOnly });
    else if (f instanceof PDFRadioGroup) out.push({ kind: "choice", name, value: f.getSelected() ?? "", options: f.getOptions(), readOnly });
  }
  return out;
}

/** Tên ô thường là mã kỹ thuật (ho_ten, txtAddress…): làm cho dễ đọc hơn. */
const pretty = (n: string) => n.replace(/^.*\./, "").replace(/[_\-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim();

export default function FillFormTool() {
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [loaded, setLoaded] = React.useState<{ file: File; fields: Field[]; error?: string } | null>(null);
  const [flatten, setFlatten] = React.useState(false);
  const fields = loaded?.file === pdf.file ? loaded.fields : [];
  const loadError = loaded?.file === pdf.file ? loaded.error : undefined;

  React.useEffect(() => {
    const file = pdf.file;
    if (!file) return;
    loadPdf(file)
      .then(readFields)
      .then((f) => setLoaded({ file, fields: f }))
      .catch((e: Error) => setLoaded({ file, fields: [], error: e.message }));
  }, [pdf.file]);

  const update = (i: number, value: string | boolean) => setLoaded((l) => (l ? { ...l, fields: l.fields.map((f, j) => (j === i ? ({ ...f, value } as Field) : f)) } : l));

  const save = () =>
    run(async () => {
      if (!pdf.file) return [];
      const doc = await loadPdf(pdf.file);
      const form = doc.getForm();
      const { PDFTextField, PDFCheckBox, PDFDropdown, PDFRadioGroup, PDFOptionList } = await pdfLib();
      for (const f of fields) {
        if (f.readOnly) continue;
        const field = form.getField(f.name);
        if (f.kind === "text" && field instanceof PDFTextField) field.setText(f.value || undefined);
        else if (f.kind === "check" && field instanceof PDFCheckBox) {
          if (f.value) field.check();
          else field.uncheck();
        }
        else if (f.kind === "choice" && f.value) {
          if (field instanceof PDFDropdown || field instanceof PDFOptionList) field.select(f.value);
          else if (field instanceof PDFRadioGroup) field.select(f.value);
        }
      }
      // Font mặc định của biểu mẫu không có dấu tiếng Việt: vẽ lại giao diện ô bằng font nhúng.
      form.updateFieldAppearances(await embedFont(doc, "sans"));
      if (flatten) form.flatten();
      return [{ name: `${baseName(pdf.file.name)}-da-dien.pdf`, blob: pdfBlob(await savePdf(doc)) }];
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-5">
          <SinglePdfPicker {...pdf} />
          {loadError && <p role="alert" className="text-sm text-danger">{loadError}</p>}
          {pdf.file && loaded?.file === pdf.file && !loadError && fields.length === 0 && (
            <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted-foreground">
              File này không có ô biểu mẫu để điền. Nếu là bản scan hoặc form in sẵn, hãy dùng công cụ <Link className="font-medium text-primary hover:underline" href="/tools/chinh-sua-pdf">Chỉnh sửa PDF</Link> để thêm chữ vào đúng chỗ.
            </p>
          )}
          {fields.length > 0 && (
            <div className="grid gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-2 sm:p-6">
              {fields.map((f, i) => {
                const id = `ff-${i}`;
                if (f.kind === "check") return <Check key={f.name} checked={f.value} onChange={(v) => update(i, v)} label={pretty(f.name)} hint={f.readOnly ? "Chỉ đọc" : undefined} />;
                if (f.kind === "choice")
                  return (
                    <Opt key={f.name} label={pretty(f.name)} htmlFor={id}>
                      <SelectInput id={id} value={f.value} onChange={(v) => update(i, v)} options={[{ value: "", label: "— Chọn —" }, ...f.options.map((o) => ({ value: o, label: o }))]} />
                    </Opt>
                  );
                return (
                  <Opt key={f.name} label={pretty(f.name)} htmlFor={id} className={f.multiline ? "sm:col-span-2" : undefined} hint={f.readOnly ? "Chỉ đọc" : undefined}>
                    {f.multiline ? (
                      <textarea id={id} value={f.value} readOnly={f.readOnly} onChange={(e) => update(i, e.target.value)} className="min-h-24 rounded-md border border-border-strong bg-surface p-2.5 text-[0.9375rem] text-heading" />
                    ) : (
                      <TextInput id={id} value={f.value} onChange={(v) => !f.readOnly && update(i, v)} />
                    )}
                  </Opt>
                );
              })}
            </div>
          )}
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          <p className="text-sm text-muted-foreground">{fields.length ? `Tìm thấy ${fields.length} ô biểu mẫu.` : "Chọn file PDF có ô biểu mẫu (form điền được)."}</p>
          <Check checked={flatten} onChange={setFlatten} label="Làm phẳng sau khi điền" hint="Người nhận không sửa được nội dung đã điền." />
          <RunBar state={state} onRun={save} label="Lưu PDF đã điền" disabled={fields.length === 0} />
        </>
      }
    />
  );
}
