"use client";

import * as React from "react";
import { useActionState } from "react";
import { Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Select, Textarea } from "@/components/ui/form-controls";
import type { LeadStatus } from "@/generated/prisma/enums";
import { addLeadNote, deleteLead, updateLeadStatus, type ActionState } from "./actions";
import { LEAD_STATUSES, statusLabels } from "./labels";

type Kind = "quote" | "traffic";

export function StatusForm({ kind, id, status, disabled }: { kind: Kind; id: string; status: LeadStatus; disabled?: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateLeadStatus, undefined);
  const formRef = React.useRef<HTMLFormElement>(null);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-2">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <label htmlFor="lead-status" className="text-sm font-medium text-heading">
        Trạng thái
      </label>
      <div className="flex gap-2">
        <Select
          id="lead-status"
          name="status"
          defaultValue={status}
          disabled={disabled || pending}
          onChange={() => formRef.current?.requestSubmit()}
          className="flex-1"
        >
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabels[s]}
            </option>
          ))}
        </Select>
        {pending && <Loader2 className="mt-3.5 size-4 animate-spin text-muted-foreground" aria-label="Đang lưu" />}
      </div>
      <p aria-live="polite" className="min-h-5 text-xs">
        {state?.error ? <span className="text-danger">{state.error}</span> : state?.ok ? <span className="text-success">Đã lưu trạng thái.</span> : null}
      </p>
    </form>
  );
}

export function NoteForm({ kind, id }: { kind: Kind; id: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(addLeadNote, undefined);
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-3 p-5">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <label htmlFor="note-body" className="sr-only">
        Ghi chú mới
      </label>
      <Textarea id="note-body" name="body" required placeholder="Đã gọi điện, khách hẹn gửi nội dung vào thứ Hai…" className="min-h-24" />
      {state?.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" size="sm" disabled={pending} className="self-end">
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        Thêm ghi chú
      </Button>
    </form>
  );
}

export function DeleteLeadButton({ kind, id, label }: { kind: Kind; id: string; label: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(deleteLead, undefined);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-danger hover:bg-danger/10">
          <Trash2 aria-hidden />
          Xoá
        </Button>
      </DialogTrigger>
      <DialogContent title="Xoá yêu cầu này?" description={`Yêu cầu của ${label} và toàn bộ ghi chú sẽ bị xoá vĩnh viễn. Thao tác được ghi vào nhật ký.`}>
        <form action={action} className="flex flex-col gap-4">
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="id" value={id} />
          {state?.error && <p className="text-sm text-danger">{state.error}</p>}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Huỷ
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending} className="bg-danger hover:bg-danger/90">
              {pending && <Loader2 className="animate-spin" aria-hidden />}
              Xoá vĩnh viễn
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
