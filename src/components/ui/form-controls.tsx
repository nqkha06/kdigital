import * as React from "react";

import { cn } from "@/lib/utils";

const controlBase =
  "w-full rounded-md border border-border-strong bg-surface px-3.5 text-[0.9375rem] text-heading placeholder:text-muted-foreground/70 transition-colors hover:border-heading/30 focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary/25 disabled:opacity-60 aria-[invalid=true]:border-danger";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(controlBase, "h-11", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(controlBase, "min-h-32 py-3 leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      className={cn(
        controlBase,
        "h-11 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%235e6778%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:16px] bg-[right_0.875rem_center] bg-no-repeat pr-10",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

/** Nhãn + điều khiển + gợi ý + lỗi, có liên kết aria đầy đủ. */
export function Field({
  label,
  htmlFor,
  required,
  hint,
  error,
  className,
  children,
}: {
  label: React.ReactNode;
  htmlFor: string;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-heading">
        {label}
        {required ? (
          <span className="text-danger" aria-hidden>
            {" "}
            *
          </span>
        ) : (
          <span className="font-normal text-muted-foreground"> (không bắt buộc)</span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={`${htmlFor}-hint`} className="text-[0.8125rem] text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="text-[0.8125rem] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Ô lựa chọn dạng thẻ (checkbox hoặc radio) — dùng input thật để giữ accessibility. */
export function ChoiceCard({
  type,
  label,
  hint,
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "type"> & {
  type: "checkbox" | "radio";
  label: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <label
      className={cn(
        "group relative flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-border-strong has-[:checked]:border-primary has-[:checked]:bg-primary-soft/50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
        className,
      )}
    >
      <input
        type={type}
        className={cn(
          "peer mt-0.5 size-4 shrink-0 appearance-none border border-border-strong bg-surface transition-colors checked:border-primary checked:bg-primary focus-visible:outline-none",
          type === "radio" ? "rounded-full checked:shadow-[inset_0_0_0_3px_var(--surface)]" : "rounded-[4px]",
        )}
        {...props}
      />
      {type === "checkbox" && (
        <svg
          viewBox="0 0 16 16"
          aria-hidden
          className="pointer-events-none absolute left-4 top-[1.0625rem] size-4 text-primary-foreground opacity-0 peer-checked:opacity-100"
        >
          <path d="M4 8.5 6.5 11 12 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      <span>
        <span className="block text-sm font-medium text-heading">{label}</span>
        {hint && <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}
