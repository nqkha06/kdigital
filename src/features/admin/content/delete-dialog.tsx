"use client";

import { useActionState } from "react";
import { Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import type { CrudState } from "./server";

/** Nút xoá có hộp xác nhận. `action` nhận FormData có trường `id`. */
export function DeleteDialog({
  id,
  label,
  description,
  action,
  compact = false,
}: {
  id: string;
  label: string;
  description?: string;
  action: (prev: CrudState, formData: FormData) => Promise<CrudState>;
  compact?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-danger hover:bg-danger/10" aria-label={`Xoá ${label}`}>
          <Trash2 aria-hidden />
          {!compact && "Xoá"}
        </Button>
      </DialogTrigger>
      <DialogContent title={`Xoá “${label}”?`} description={description ?? "Thao tác không thể hoàn tác và được ghi vào nhật ký."}>
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="id" value={id} />
          {state && !state.ok && <p className="text-sm text-danger">{state.message}</p>}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Huỷ
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending} className="bg-danger hover:bg-danger/90">
              {pending && <Loader2 className="animate-spin" aria-hidden />}
              Xoá
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
