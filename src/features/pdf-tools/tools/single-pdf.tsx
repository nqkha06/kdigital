"use client";

import * as React from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";

import { readBytes } from "../lib/files";
import { Dropzone, FileList } from "../ui/kit";
import { usePdfjs } from "../ui/page-grid";

/** Trạng thái dùng chung cho công cụ làm việc với một file PDF. */
export function useSinglePdf(onReset?: () => void) {
  const [file, setFile] = React.useState<File | null>(null);
  const [bytes, setBytes] = React.useState<Uint8Array | null>(null);
  const preview = usePdfjs(bytes);
  const pick = async (f: File) => {
    setFile(f);
    setBytes(await readBytes(f));
    onReset?.();
  };
  const clear = () => {
    setFile(null);
    setBytes(null);
    onReset?.();
  };
  return { file, bytes, doc: preview.doc, error: preview.error, loading: preview.loading, pick, clear };
}

export function SinglePdfPicker({
  file,
  doc,
  error,
  pick,
  clear,
  accept = ".pdf",
}: {
  file: File | null;
  doc: PDFDocumentProxy | null;
  error: string | null;
  pick: (f: File) => void;
  clear: () => void;
  accept?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      {!file ? (
        <Dropzone accept={accept} onFiles={(f) => pick(f[0])} />
      ) : (
        <FileList files={[file]} onChange={clear} renderExtra={() => doc && <p className="text-xs text-muted-foreground">{doc.numPages} trang</p>} />
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
