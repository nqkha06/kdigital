"use client";

import { useActionState } from "react";
import { Copy, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { duplicateTemplate } from "./actions";

/** Nhân bản mẫu thành bản nháp mới rồi mở trang sửa của bản sao. */
export function DuplicateTemplateButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState(duplicateTemplate, undefined);
  return (
    <form action={action} className="inline-flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="secondary" size="sm" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Copy aria-hidden />}
        Nhân bản
      </Button>
      {state && !state.ok && <span className="text-sm text-danger">{state.message}</span>}
    </form>
  );
}
