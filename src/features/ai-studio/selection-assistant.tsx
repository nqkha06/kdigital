"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";

import { toneOptions } from "@/lib/editorial/brief";
import { ASSIST_OPS, type AssistOp } from "@/lib/editorial/types";
import { useStudio } from "./context";
import { contextAround, linksIn, selectionMarkdown } from "./editor-ops";

/**
 * Trợ lý nổi trên vùng chọn: viết lại, rút gọn, mở rộng, đơn giản hoá, đổi giọng, sửa lỗi, SEO, phương án khác.
 * Kết quả hiện ở tab Trợ lý để chấp nhận/từ chối — không sửa bài khi chưa được đồng ý.
 */
export function SelectionAssistant() {
  const s = useStudio();
  const editor = s.editor;
  const [box, setBox] = React.useState<{ top: number; left: number; from: number; to: number } | null>(null);
  const [open, setOpen] = React.useState(false);
  const [tone, setTone] = React.useState(false);

  React.useEffect(() => {
    if (!editor) return;
    const update = () => {
      const { from, to, empty } = editor.state.selection;
      const text = empty ? "" : editor.state.doc.textBetween(from, to, " ");
      if (empty || text.trim().length < 3 || !editor.isFocused) {
        if (!open) setBox(null);
        return;
      }
      const container = document.getElementById("studio-editor");
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const start = editor.view.coordsAtPos(from);
      setBox({ top: start.top - rect.top - 44, left: Math.max(8, Math.min(start.left - rect.left, rect.width - 220)), from, to });
    };
    editor.on("selectionUpdate", update);
    editor.on("blur", () => setTimeout(update, 150));
    return () => {
      editor.off("selectionUpdate", update);
    };
  }, [editor, open]);

  if (!editor || !box) return null;

  const run = async (op: AssistOp, toneKey = "") => {
    setOpen(false);
    setTone(false);
    const { from, to } = box;
    const plain = editor.state.doc.textBetween(from, to, "\n\n");
    if (plain.length > 6000) {
      s.notify("Đoạn chọn quá dài (tối đa khoảng 6.000 ký tự). Dùng thao tác theo phần ở cột trái.", "error");
      return;
    }
    const md = selectionMarkdown(editor, from, to);
    const res = await s.run({ kind: "ASSIST", op, text: plain, context: contextAround(editor, from), tone: toneKey }, { flush: false });
    if (res.ok) {
      s.registerAssist(res.data, { range: { from, to }, links: [...linksIn(md)] });
      s.setTab("assistant");
    }
  };

  return (
    <div className="absolute z-20" style={{ top: Math.max(0, box.top), left: box.left }} onMouseDown={(e) => e.preventDefault()}>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} disabled={!s.flags.configured} className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-sm font-medium text-heading shadow-sm hover:bg-surface-2">
          <Sparkles className="size-3.5 text-primary" aria-hidden />
          Trợ lý AI
        </button>
      ) : (
        <div role="menu" aria-label="Trợ lý AI cho đoạn đã chọn" className="w-56 rounded-md border border-border-strong bg-surface p-1 shadow-md" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          {!tone ? (
            (Object.keys(ASSIST_OPS) as AssistOp[]).map((op) => (
              <button key={op} type="button" role="menuitem" onClick={() => (op === "tone" ? setTone(true) : void run(op))} className="block w-full rounded px-2.5 py-1.5 text-left text-sm text-foreground hover:bg-surface-2 focus-visible:bg-surface-2">
                {ASSIST_OPS[op]}
                {op === "tone" ? "…" : ""}
              </button>
            ))
          ) : (
            <>
              {Object.entries(toneOptions).map(([k, label]) => (
                <button key={k} type="button" role="menuitem" onClick={() => void run("tone", k)} className="block w-full rounded px-2.5 py-1.5 text-left text-sm text-foreground hover:bg-surface-2">
                  {label}
                </button>
              ))}
            </>
          )}
          <button type="button" onClick={() => (tone ? setTone(false) : setOpen(false))} className="mt-1 block w-full rounded border-t border-border px-2.5 py-1.5 text-left text-[0.8125rem] text-muted-foreground hover:bg-surface-2">
            {tone ? "← Quay lại" : "Đóng"}
          </button>
        </div>
      )}
    </div>
  );
}
