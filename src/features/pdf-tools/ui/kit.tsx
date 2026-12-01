"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, Download, FileUp, GripVertical, Loader2, RotateCcw, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { downloadBlob, formatBytes, matchesAccept, MAX_BROWSER_MB, zipFiles, type OutputFile } from "../lib/files";

/* ------------------------------------------------------------------ Dropzone */

export function Dropzone({
  accept,
  multiple = false,
  onFiles,
  label,
  hint,
  compact = false,
  maxMb = MAX_BROWSER_MB,
  capture = false,
}: {
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  label?: string;
  hint?: string;
  compact?: boolean;
  maxMb?: number;
  /** Mở camera sau trên điện thoại (máy tính vẫn chọn file như thường). */
  capture?: boolean;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [over, setOver] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const id = React.useId();

  const take = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const all = Array.from(list);
    const ok = all.filter((f) => matchesAccept(f, accept));
    const tooBig = ok.filter((f) => f.size > maxMb * 1024 * 1024);
    const good = ok.filter((f) => f.size <= maxMb * 1024 * 1024);
    if (ok.length < all.length) setError(`Bỏ qua ${all.length - ok.length} file không đúng định dạng (${accept.replaceAll(",", ", ")}).`);
    else if (tooBig.length) setError(`File vượt quá ${maxMb} MB: ${tooBig.map((f) => f.name).join(", ")}`);
    else setError(null);
    if (good.length) onFiles(multiple ? good : good.slice(0, 1));
  };

  return (
    <div>
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed text-center transition-colors",
          compact ? "px-4 py-6" : "px-6 py-14 sm:py-20",
          over ? "border-primary bg-primary-soft" : "border-border-strong bg-surface hover:border-primary/60 hover:bg-primary-soft/40",
        )}
      >
        <span className={cn("inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground", compact ? "size-10" : "size-14")}>
          <FileUp className={compact ? "size-5" : "size-6"} aria-hidden />
        </span>
        <span className={cn("font-semibold text-heading", compact ? "text-[0.9375rem]" : "text-lg")}>{label ?? (multiple ? "Chọn file hoặc kéo thả vào đây" : "Chọn file hoặc kéo thả vào đây")}</span>
        <span className="text-sm text-muted-foreground">{hint ?? `Định dạng: ${accept.replaceAll(",", ", ")} · tối đa ${maxMb} MB mỗi file`}</span>
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          {...(capture ? { capture: "environment" as const } : {})}
          className="sr-only"
          onChange={(e) => {
            take(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Danh sách file */

export function FileList({
  files,
  onChange,
  reorderable = false,
  renderExtra,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  reorderable?: boolean;
  renderExtra?: (file: File, index: number) => React.ReactNode;
}) {
  const [drag, setDrag] = React.useState<number | null>(null);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= files.length) return;
    const next = files.slice();
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    onChange(next);
  };
  return (
    <ol className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
      {files.map((f, i) => (
        <li
          key={`${f.name}-${f.size}-${f.lastModified}-${i}`}
          draggable={reorderable}
          onDragStart={() => setDrag(i)}
          onDragOver={(e) => reorderable && e.preventDefault()}
          onDrop={() => {
            if (drag !== null && drag !== i) move(drag, i);
            setDrag(null);
          }}
          className={cn("flex items-center gap-3 px-4 py-3", drag === i && "opacity-50")}
        >
          {reorderable && <GripVertical className="size-4 shrink-0 cursor-grab text-muted-foreground" aria-hidden />}
          <span className="w-6 shrink-0 text-sm tabular-nums text-muted-foreground">{i + 1}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.9375rem] font-medium text-heading">{f.name}</p>
            <p className="text-xs text-muted-foreground">{formatBytes(f.size)}</p>
            {renderExtra?.(f, i)}
          </div>
          {reorderable && (
            <div className="flex gap-1">
              <IconButton label={`Đưa ${f.name} lên`} onClick={() => move(i, i - 1)} disabled={i === 0}>
                <ArrowUp className="size-4" />
              </IconButton>
              <IconButton label={`Đưa ${f.name} xuống`} onClick={() => move(i, i + 1)} disabled={i === files.length - 1}>
                <ArrowDown className="size-4" />
              </IconButton>
            </div>
          )}
          <IconButton label={`Bỏ ${f.name}`} onClick={() => onChange(files.filter((_, j) => j !== i))}>
            <X className="size-4" />
          </IconButton>
        </li>
      ))}
    </ol>
  );
}

export function IconButton({ label, children, className, ...props }: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn("inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-2 hover:text-heading disabled:opacity-30", className)}
      {...props}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ Điều khiển */

export function Opt({ label, hint, children, className, htmlFor }: { label: string; hint?: React.ReactNode; children: React.ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-heading">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  );
}

const ctrl =
  "h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-[0.9375rem] text-heading focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary/25";

export function NumberInput({ value, onChange, min, max, step = 1, id, suffix }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; id?: string; suffix?: string }) {
  return (
    <div className="relative">
      <input
        id={id}
        type="number"
        inputMode="decimal"
        className={cn(ctrl, suffix && "pr-12")}
        value={Number.isFinite(value) ? value : ""}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const v = e.target.valueAsNumber;
          if (Number.isFinite(v)) onChange(v);
        }}
      />
      {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{suffix}</span>}
    </div>
  );
}

export function TextInput({ value, onChange, id, placeholder, type = "text", autoComplete }: { value: string; onChange: (v: string) => void; id?: string; placeholder?: string; type?: string; autoComplete?: string }) {
  return <input id={id} type={type} autoComplete={autoComplete} className={ctrl} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

export function SelectInput<T extends string>({ value, onChange, options, id }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; id?: string }) {
  return (
    <select id={id} className={cn(ctrl, "pr-8")} value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1 rounded-lg bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
            value === o.value ? "bg-surface text-heading shadow-sm" : "text-muted-foreground hover:text-heading",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Check({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  const id = React.useId();
  return (
    <div className="flex items-start gap-2.5">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
      <label htmlFor={id} className="text-sm leading-snug text-heading">
        {label}
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </label>
    </div>
  );
}

export function ColorInput({ value, onChange, id }: { value: string; onChange: (v: string) => void; id?: string }) {
  return (
    <div className="flex items-center gap-2">
      <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-10 w-12 cursor-pointer rounded-md border border-border-strong bg-surface p-1" />
      <span className="font-mono text-xs uppercase text-muted-foreground">{value}</span>
    </div>
  );
}

export function Range({ value, onChange, min, max, step = 1, id, format }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; id?: string; format?: (v: number) => string }) {
  return (
    <div className="flex items-center gap-3">
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="flex-1 accent-[var(--primary)]" />
      <span className="w-14 text-right text-sm tabular-nums text-heading">{format ? format(value) : value}</span>
    </div>
  );
}

/** 9 vị trí trên trang. */
export type Pos = "tl" | "tc" | "tr" | "ml" | "mc" | "mr" | "bl" | "bc" | "br";
export function PositionPicker({ value, onChange, label = "Vị trí" }: { value: Pos; onChange: (v: Pos) => void; label?: string }) {
  const all: Pos[] = ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"];
  const names: Record<Pos, string> = { tl: "Trên trái", tc: "Trên giữa", tr: "Trên phải", ml: "Giữa trái", mc: "Chính giữa", mr: "Giữa phải", bl: "Dưới trái", bc: "Dưới giữa", br: "Dưới phải" };
  return (
    <div role="radiogroup" aria-label={label} className="grid w-[120px] grid-cols-3 gap-1 rounded-lg border border-border-strong bg-surface p-1.5">
      {all.map((p) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={value === p}
          aria-label={names[p]}
          title={names[p]}
          onClick={() => onChange(p)}
          className={cn("aspect-square rounded-sm transition-colors", value === p ? "bg-primary" : "bg-surface-2 hover:bg-border-strong")}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Chạy & kết quả */

export type RunState = { status: "idle" } | { status: "running"; message: string } | { status: "done"; outputs: OutputFile[]; note?: string } | { status: "error"; message: string };

export function useRunner() {
  const [state, setState] = React.useState<RunState>({ status: "idle" });
  const run = React.useCallback(async (job: (progress: (msg: string) => void) => Promise<OutputFile[] | { outputs: OutputFile[]; note?: string }>) => {
    setState({ status: "running", message: "Đang xử lý…" });
    try {
      const r = await job((message) => setState({ status: "running", message }));
      const res = Array.isArray(r) ? { outputs: r } : r;
      setState({ status: "done", ...res });
    } catch (e) {
      console.error(e);
      setState({ status: "error", message: (e as Error)?.message || "Có lỗi xảy ra khi xử lý." });
    }
  }, []);
  const reset = React.useCallback(() => setState({ status: "idle" }), []);
  return { state, run, reset };
}

export function RunBar({ state, onRun, label, disabled }: { state: RunState; onRun: () => void; label: string; disabled?: boolean }) {
  const running = state.status === "running";
  return (
    <div className="flex flex-col gap-3">
      <Button size="lg" className="h-12 w-full rounded-full text-[0.9375rem]" onClick={onRun} disabled={disabled || running}>
        {running ? (
          <>
            <Loader2 className="animate-spin" aria-hidden />
            {state.message}
          </>
        ) : (
          label
        )}
      </Button>
      {state.status === "error" && (
        <p role="alert" className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          {state.message}
        </p>
      )}
    </div>
  );
}

export function Results({ state, onReset, original }: { state: RunState; onReset: () => void; original?: number }) {
  const [zipping, setZipping] = React.useState(false);
  if (state.status !== "done") return null;
  const total = state.outputs.reduce((s, o) => s + o.blob.size, 0);
  return (
    <section aria-live="polite" className="rounded-2xl border border-success/30 bg-success/5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Xong. {state.outputs.length > 1 ? `${state.outputs.length} file kết quả` : "File của bạn đã sẵn sàng"}</h2>
        <button type="button" onClick={onReset} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-heading">
          <RotateCcw className="size-4" aria-hidden />
          Làm lại
        </button>
      </div>
      {original !== undefined && state.outputs.length === 1 && (
        <p className="mt-1 text-sm text-muted-foreground">
          {formatBytes(original)} → <strong className="text-heading">{formatBytes(total)}</strong>
          {original > 0 && ` (${total <= original ? "giảm" : "tăng"} ${Math.abs(Math.round((1 - total / original) * 100))}%)`}
        </p>
      )}
      {state.note && <p className="mt-2 text-sm text-muted-foreground">{state.note}</p>}
      <ul className="mt-4 flex flex-col gap-2">
        {state.outputs.slice(0, 50).map((o, i) => (
          <li key={i} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-2.5">
            <span className="min-w-0 truncate text-sm font-medium text-heading">{o.name}</span>
            <span className="flex shrink-0 items-center gap-3">
              <span className="text-xs text-muted-foreground">{formatBytes(o.blob.size)}</span>
              <Button size="sm" variant={state.outputs.length === 1 ? "primary" : "secondary"} onClick={() => downloadBlob(o.blob, o.name)}>
                <Download aria-hidden />
                Tải về
              </Button>
            </span>
          </li>
        ))}
      </ul>
      {state.outputs.length > 50 && <p className="mt-2 text-sm text-muted-foreground">… và {state.outputs.length - 50} file khác trong ZIP.</p>}
      {state.outputs.length > 1 && (
        <Button
          className="mt-4 rounded-full"
          disabled={zipping}
          onClick={async () => {
            setZipping(true);
            try {
              const z = await zipFiles(state.outputs, "kdigital-ket-qua.zip");
              downloadBlob(z.blob, z.name);
            } finally {
              setZipping(false);
            }
          }}
        >
          {zipping ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />}
          Tải tất cả (ZIP)
        </Button>
      )}
    </section>
  );
}

/** Bố cục chuẩn: cột trái nội dung chính, cột phải tuỳ chọn + nút chạy. */
export function ToolLayout({ main, side }: { main: React.ReactNode; side: React.ReactNode }) {
  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">{main}</div>
      <aside className="lg:col-span-4">
        <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6 lg:sticky lg:top-24">{side}</div>
      </aside>
    </div>
  );
}
