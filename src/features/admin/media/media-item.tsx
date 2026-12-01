"use client";

import * as React from "react";
import { useActionState } from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { DeleteDialog } from "../content/delete-dialog";
import type { CrudState } from "../content/server";
import { deleteMedia, updateMediaAlt } from "./actions";

export function MediaItem({ asset }: { asset: { id: string; url: string; filename: string; alt: string; width: number | null; height: number | null; size: number } }) {
  const [state, action, pending] = useActionState<CrudState, FormData>(updateMediaAlt, undefined);
  const [copied, setCopied] = React.useState(false);

  async function copy() {
    const full = asset.url.startsWith("/") ? `${window.location.origin}${asset.url}` : asset.url;
    await navigator.clipboard.writeText(full);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <li className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface">
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh xem trước trong admin */}
      <img src={asset.url} alt={asset.alt || asset.filename} loading="lazy" className="aspect-[4/3] w-full bg-surface-2 object-cover" />
      <div className="flex flex-1 flex-col gap-2 p-3">
        <p className="truncate text-sm font-medium text-heading" title={asset.filename}>
          {asset.filename}
        </p>
        <p className="text-xs text-muted-foreground">
          {asset.width && asset.height ? `${asset.width}×${asset.height}, ` : ""}
          {(asset.size / 1024).toFixed(0)} KB
        </p>
        <form action={action} className="flex gap-1.5">
          <input type="hidden" name="id" value={asset.id} />
          <label htmlFor={`alt-${asset.id}`} className="sr-only">
            Mô tả ảnh
          </label>
          <Input id={`alt-${asset.id}`} name="alt" defaultValue={asset.alt} placeholder="Mô tả ảnh (alt)" className="h-8 text-sm" />
          <Button type="submit" size="sm" variant="secondary" disabled={pending} className="h-8 px-2.5">
            Lưu
          </Button>
        </form>
        {state && <p className={state.ok ? "text-xs text-success" : "text-xs text-danger"}>{state.ok ? state.message : state.message}</p>}
        <div className="mt-auto flex items-center justify-between">
          <Button type="button" variant="ghost" size="sm" onClick={copy}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? "Đã chép" : "Chép URL"}
          </Button>
          <DeleteDialog id={asset.id} label={asset.filename} action={deleteMedia} compact description="Ảnh sẽ bị xoá khỏi kho lưu trữ. Không xoá được nếu ảnh đang được dùng." />
        </div>
      </div>
    </li>
  );
}
