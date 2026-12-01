"use client";

import * as React from "react";
import { useActionState } from "react";
import { Loader2, Pencil, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { ChoiceCard, Field, Input } from "@/components/ui/form-controls";
import { roleDescriptions, roleLabels } from "@/server/auth/permissions";
import type { UserRole } from "@/generated/prisma/enums";
import { createUser, updateUser, type UserActionState } from "./actions";

const ROLES: UserRole[] = ["ADMIN", "EDITOR", "SALES"];

function RolePicker({ defaultValue, disabled }: { defaultValue: UserRole; disabled?: boolean }) {
  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled}>
      <legend className="mb-1 text-sm font-medium text-heading">Vai trò</legend>
      {ROLES.map((r) => (
        <ChoiceCard key={r} type="radio" name="role" value={r} defaultChecked={r === defaultValue} label={roleLabels[r]} hint={roleDescriptions[r]} className="p-3" />
      ))}
      {disabled && <input type="hidden" name="role" value={defaultValue} />}
    </fieldset>
  );
}

function useCloseOnSuccess(state: UserActionState) {
  const [open, setOpen] = React.useState(false);
  const [handled, setHandled] = React.useState<UserActionState>(undefined);
  if (state?.ok && state !== handled) {
    setHandled(state);
    setOpen(false);
  }
  return [open, setOpen] as const;
}

export function CreateUserDialog() {
  const [state, action, pending] = useActionState<UserActionState, FormData>(createUser, undefined);
  const [open, setOpen] = useCloseOnSuccess(state);
  const fe = state?.fieldErrors;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus aria-hidden />
          Thêm người dùng
        </Button>
      </DialogTrigger>
      <DialogContent title="Thêm người dùng" description="Người dùng đăng nhập bằng email và mật khẩu tạm thời này, sau đó tự đổi mật khẩu.">
        <form action={action} className="flex flex-col gap-4">
          <Field label="Họ tên" htmlFor="u-name" required error={fe?.name?.[0]}>
            <Input id="u-name" name="name" required />
          </Field>
          <Field label="Email" htmlFor="u-email" required error={fe?.email?.[0]}>
            <Input id="u-email" name="email" type="email" required autoComplete="off" />
          </Field>
          <Field label="Mật khẩu tạm thời" htmlFor="u-password" required hint="Tối thiểu 10 ký tự, có chữ và số." error={fe?.password?.[0]}>
            <Input id="u-password" name="password" type="text" required autoComplete="new-password" />
          </Field>
          <RolePicker defaultValue="EDITOR" />
          {state?.error && !fe && <p className="text-sm text-danger">{state.error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Huỷ
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" aria-hidden />}
              Tạo người dùng
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EditUserDialog({
  user,
  isSelf,
}: {
  user: { id: string; name: string; email: string; role: UserRole; isActive: boolean };
  isSelf: boolean;
}) {
  const [state, action, pending] = useActionState<UserActionState, FormData>(updateUser, undefined);
  const [open, setOpen] = useCloseOnSuccess(state);
  const fe = state?.fieldErrors;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={`Sửa ${user.name}`}>
          <Pencil aria-hidden />
          Sửa
        </Button>
      </DialogTrigger>
      <DialogContent title={`Sửa ${user.name}`} description={user.email}>
        <form action={action} className="flex flex-col gap-4">
          <input type="hidden" name="id" value={user.id} />
          <Field label="Họ tên" htmlFor={`e-name-${user.id}`} required error={fe?.name?.[0]}>
            <Input id={`e-name-${user.id}`} name="name" defaultValue={user.name} required />
          </Field>
          <RolePicker defaultValue={user.role} disabled={isSelf} />
          <Field label="Trạng thái" htmlFor={`e-active-${user.id}`}>
            <select
              id={`e-active-${user.id}`}
              name="isActive"
              defaultValue={String(user.isActive)}
              disabled={isSelf}
              className="h-11 rounded-md border border-border-strong bg-surface px-3.5 text-[0.9375rem] text-heading"
            >
              <option value="true">Đang hoạt động</option>
              <option value="false">Đã khoá</option>
            </select>
            {isSelf && <input type="hidden" name="isActive" value="true" />}
          </Field>
          <Field
            label="Đặt lại mật khẩu"
            htmlFor={`e-pass-${user.id}`}
            hint="Để trống nếu không đổi. Người dùng sẽ bị đăng xuất khỏi mọi thiết bị."
            error={fe?.newPassword?.[0]}
          >
            <Input id={`e-pass-${user.id}`} name="newPassword" type="text" autoComplete="new-password" />
          </Field>
          {state?.error && <p className="text-sm text-danger">{state.error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Huỷ
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" aria-hidden />}
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
