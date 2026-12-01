"use client";

import * as React from "react";
import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from "@tiptap/react";
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Minus, Quote, Redo2, Undo2, Unlink } from "lucide-react";

import { editorExtensions } from "@/lib/tiptap/extensions";
import { cn } from "@/lib/utils";
import { useFieldError } from "../content/form-kit";
import { MediaPickerDialog } from "../media/media-picker";

/** Trình soạn thảo Tiptap. Giá trị gửi lên form là JSON trong input ẩn `name`. */
export function RichTextEditor({ name, label, defaultValue }: { name: string; label: string; defaultValue: JSONContent | null }) {
  const [json, setJson] = React.useState(() => JSON.stringify(defaultValue ?? { type: "doc", content: [] }));
  const [picker, setPicker] = React.useState(false);
  const error = useFieldError(name);

  const editor = useEditor({
    extensions: editorExtensions,
    content: defaultValue ?? "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "kd-prose min-h-[420px] max-w-none px-5 py-4 focus:outline-none",
        "aria-label": label,
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor: e }) => setJson(JSON.stringify(e.getJSON())),
  });

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-heading">
        {label} <span className="text-danger" aria-hidden>*</span>
      </p>
      <input type="hidden" name={name} value={json} />
      <div className={cn("overflow-hidden rounded-lg border bg-surface", error ? "border-danger" : "border-border-strong")}>
        {editor && <Toolbar editor={editor} onPickImage={() => setPicker(true)} />}
        <EditorContent editor={editor} />
      </div>
      {error && <p className="text-[0.8125rem] text-danger">{error}</p>}
      <MediaPickerDialog
        open={picker}
        onOpenChange={setPicker}
        onPick={(a) => editor?.chain().focus().setImage({ src: a.url, alt: a.alt || a.filename }).run()}
      />
    </div>
  );
}

export function Toolbar({ editor, onPickImage }: { editor: Editor; onPickImage: () => void }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  function setLink() {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Đường dẫn (https://… hoặc /trang-noi-bo)", prev ?? "https://");
    if (url === null) return;
    if (url.trim() === "") editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  const btn = (active: boolean) =>
    cn("inline-flex size-8 items-center justify-center rounded-md text-foreground transition-colors hover:bg-surface-2 disabled:opacity-40", active && "bg-primary-soft text-primary");

  return (
    <div
      role="toolbar"
      aria-label="Định dạng"
      // Giữ focus và vùng chọn trong trình soạn thảo khi bấm nút bằng chuột.
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) e.preventDefault();
      }}
      className="flex flex-wrap items-center gap-0.5 border-b border-border bg-background px-2 py-1.5"
    >
      <button type="button" className={btn(state.h2)} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} aria-label="Tiêu đề 2" aria-pressed={state.h2}>
        <Heading2 className="size-4" aria-hidden />
      </button>
      <button type="button" className={btn(state.h3)} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} aria-label="Tiêu đề 3" aria-pressed={state.h3}>
        <Heading3 className="size-4" aria-hidden />
      </button>
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      <button type="button" className={btn(state.bold)} onClick={() => editor.chain().focus().toggleBold().run()} aria-label="In đậm" aria-pressed={state.bold}>
        <Bold className="size-4" aria-hidden />
      </button>
      <button type="button" className={btn(state.italic)} onClick={() => editor.chain().focus().toggleItalic().run()} aria-label="In nghiêng" aria-pressed={state.italic}>
        <Italic className="size-4" aria-hidden />
      </button>
      <button type="button" className={btn(state.link)} onClick={setLink} aria-label="Chèn liên kết" aria-pressed={state.link}>
        <Link2 className="size-4" aria-hidden />
      </button>
      {state.link && (
        <button type="button" className={btn(false)} onClick={() => editor.chain().focus().unsetLink().run()} aria-label="Bỏ liên kết">
          <Unlink className="size-4" aria-hidden />
        </button>
      )}
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      <button type="button" className={btn(state.bullet)} onClick={() => editor.chain().focus().toggleBulletList().run()} aria-label="Danh sách" aria-pressed={state.bullet}>
        <List className="size-4" aria-hidden />
      </button>
      <button type="button" className={btn(state.ordered)} onClick={() => editor.chain().focus().toggleOrderedList().run()} aria-label="Danh sách đánh số" aria-pressed={state.ordered}>
        <ListOrdered className="size-4" aria-hidden />
      </button>
      <button type="button" className={btn(state.quote)} onClick={() => editor.chain().focus().toggleBlockquote().run()} aria-label="Trích dẫn" aria-pressed={state.quote}>
        <Quote className="size-4" aria-hidden />
      </button>
      <button type="button" className={btn(false)} onClick={() => editor.chain().focus().setHorizontalRule().run()} aria-label="Đường kẻ ngang">
        <Minus className="size-4" aria-hidden />
      </button>
      <button type="button" className={btn(false)} onClick={onPickImage} aria-label="Chèn ảnh từ thư viện">
        <ImagePlus className="size-4" aria-hidden />
      </button>
      <span className="ml-auto" />
      <button type="button" className={btn(false)} onClick={() => editor.chain().focus().undo().run()} disabled={!state.canUndo} aria-label="Hoàn tác">
        <Undo2 className="size-4" aria-hidden />
      </button>
      <button type="button" className={btn(false)} onClick={() => editor.chain().focus().redo().run()} disabled={!state.canRedo} aria-label="Làm lại">
        <Redo2 className="size-4" aria-hidden />
      </button>
    </div>
  );
}
