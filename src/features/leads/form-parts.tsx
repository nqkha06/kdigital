"use client";

import * as React from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

import type { FormResult } from "./schemas";

/**
 * Trường chống spam: honeypot ẩn + thời điểm hiển thị form.
 * startedAt được gán sau khi mount để không ảnh hưởng render phía server.
 */
export function SpamGuard<T extends FieldValues & { website?: string; startedAt: number }>({
  form,
}: {
  form: UseFormReturn<T>;
}) {
  const { register, setValue } = form;
  React.useEffect(() => {
    setValue("startedAt" as Path<T>, Date.now() as T[Path<T>]);
  }, [setValue]);

  return (
    <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Website
        <input type="text" tabIndex={-1} autoComplete="off" {...register("website" as Path<T>)} />
      </label>
    </div>
  );
}

/** Gán lỗi trả về từ server vào từng trường của form. */
export function applyServerErrors<T extends FieldValues>(form: UseFormReturn<T>, result: FormResult) {
  if (result.ok || !result.fieldErrors) return;
  for (const [name, messages] of Object.entries(result.fieldErrors)) {
    if (messages?.[0]) form.setError(name as Path<T>, { type: "server", message: messages[0] });
  }
}

export function FormAlert({ message }: { message: string }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-lg border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>{message}</p>
    </div>
  );
}

export function FormSuccess({
  title,
  body,
  action,
}: {
  title: string;
  body: React.ReactNode;
  action?: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="status"
      className="flex flex-col items-start gap-4 rounded-xl border border-success/30 bg-success/5 p-8 outline-none"
    >
      <CheckCircle2 className="size-8 text-success" aria-hidden />
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="mt-2 max-w-[56ch] leading-relaxed text-muted-foreground">{body}</p>
      </div>
      {action}
    </div>
  );
}
