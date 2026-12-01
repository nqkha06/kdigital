"use client";

import * as React from "react";
import { useActionState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { cn } from "@/lib/utils";
import type { CrudState } from "./server";

/* Bộ form dùng chung cho các module nội dung trong Admin. */

const FormStateContext = React.createContext<CrudState>(undefined);
export const useFieldError = (name: string) => {
  const state = React.useContext(FormStateContext);
  return state && !state.ok ? state.fieldErrors?.[name]?.[0] : undefined;
};

export function CrudForm({
  action,
  children,
  submitLabel = "Lưu thay đổi",
  submitValue,
  secondary,
  footer,
  className,
  onSuccess,
}: {
  action: (prev: CrudState, formData: FormData) => Promise<CrudState>;
  children: React.ReactNode;
  submitLabel?: string;
  /** Giá trị trường `intent` gửi kèm nút chính (ví dụ "publish"). */
  submitValue?: string;
  /** Nút gửi phụ, ví dụ "Lưu nháp" (intent = value). */
  secondary?: { label: string; value: string };
  /** Nội dung thêm ở thanh lưu (trạng thái, liên kết xem trước). */
  footer?: React.ReactNode;
  className?: string;
  onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [handled, setHandled] = React.useState<CrudState>(undefined);
  if (state?.ok && state !== handled) {
    setHandled(state);
    onSuccess?.();
  }

  return (
    <FormStateContext value={state}>
      <form action={formAction} noValidate className={cn("flex flex-col gap-6", className)}>
        {children}
        <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-4 border-t border-border bg-background/95 px-1 py-4 backdrop-blur">
          <Button type="submit" disabled={pending} {...(submitValue ? { name: "intent", value: submitValue } : {})}>
            {pending && <Loader2 className="animate-spin" aria-hidden />}
            {pending ? "Đang lưu…" : submitLabel}
          </Button>
          {secondary && (
            <Button type="submit" variant="secondary" disabled={pending} name="intent" value={secondary.value}>
              {secondary.label}
            </Button>
          )}
          {footer}
          <p aria-live="polite" className="text-sm">
            {state?.ok ? (
              <span className="inline-flex items-center gap-1.5 text-success">
                <CheckCircle2 className="size-4" aria-hidden />
                {state.message ?? "Đã lưu."}
              </span>
            ) : state && !state.ok ? (
              <span className="text-danger">{state.message}</span>
            ) : null}
          </p>
        </div>
      </form>
    </FormStateContext>
  );
}

export function FormSection({ title, description, children, stacked = false }: { title: string; description?: string; children: React.ReactNode; stacked?: boolean }) {
  return (
    <fieldset className={cn("grid gap-6 rounded-lg border border-border bg-surface p-5", !stacked && "md:grid-cols-[220px_1fr]")}>
      <div>
        <legend className="text-sm font-semibold text-heading">{title}</legend>
        {description && <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </fieldset>
  );
}

type Common = { name: string; label: string; required?: boolean; hint?: React.ReactNode; className?: string };

export function TextField({ name, label, required, hint, className, ...props }: Common & Omit<React.ComponentProps<"input">, "name">) {
  const error = useFieldError(name);
  const id = `f-${name}`;
  return (
    <Field label={label} htmlFor={id} required={required} hint={hint} error={error} className={className}>
      <Input id={id} name={name} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} {...props} />
    </Field>
  );
}

export function TextAreaField({ name, label, required, hint, className, rows = 4, ...props }: Common & Omit<React.ComponentProps<"textarea">, "name">) {
  const error = useFieldError(name);
  const id = `f-${name}`;
  return (
    <Field label={label} htmlFor={id} required={required} hint={hint} error={error} className={className}>
      <Textarea id={id} name={name} rows={rows} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} className="min-h-0" {...props} />
    </Field>
  );
}

export function SelectField({
  name,
  label,
  required,
  hint,
  className,
  options,
  ...props
}: Common & Omit<React.ComponentProps<"select">, "name"> & { options: { value: string; label: string }[] }) {
  const error = useFieldError(name);
  const id = `f-${name}`;
  return (
    <Field label={label} htmlFor={id} required={required} hint={hint} error={error} className={className}>
      <Select id={id} name={name} aria-invalid={!!error} {...props}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </Field>
  );
}

export function CheckboxField({ name, label, hint, defaultChecked }: { name: string; label: string; hint?: string; defaultChecked?: boolean }) {
  const id = `f-${name}`;
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
      <input id={id} type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 size-4 rounded border-border-strong accent-[var(--primary)]" />
      <span>
        <span className="block text-sm font-medium text-heading">{label}</span>
        {hint && <span className="block text-[0.8125rem] text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}

export function FormGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-5 sm:grid-cols-2">{children}</div>;
}
