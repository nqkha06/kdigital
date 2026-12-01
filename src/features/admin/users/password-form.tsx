"use client";

import * as React from "react";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { changeOwnPassword, type UserActionState } from "./actions";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<UserActionState, FormData>(changeOwnPassword, undefined);
  const ref = React.useRef<HTMLFormElement>(null);
  React.useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  const fe = state?.fieldErrors;

  return (
    <form ref={ref} action={action} className="flex max-w-md flex-col gap-4 p-5">
      <Field label="Mật khẩu hiện tại" htmlFor="currentPassword" required error={fe?.currentPassword?.[0]}>
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
      </Field>
      <Field label="Mật khẩu mới" htmlFor="newPassword" required hint="Tối thiểu 10 ký tự, có chữ và số." error={fe?.newPassword?.[0]}>
        <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required />
      </Field>
      <Field label="Nhập lại mật khẩu mới" htmlFor="confirm" required error={fe?.confirm?.[0]}>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
      </Field>
      <p aria-live="polite" className="text-sm">
        {state?.ok ? <span className="text-success">Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất.</span> : state?.error && !fe ? <span className="text-danger">{state.error}</span> : null}
      </p>
      <Button type="submit" disabled={pending} className="self-start">
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        Đổi mật khẩu
      </Button>
    </form>
  );
}
