"use client";

import * as React from "react";
import { FilePenLine, FileSearch, ListTree, Maximize2, Search, Sparkles, SpellCheck2, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { modeInfo, type EditorialModeKey } from "@/lib/editorial/brief";
import { cn } from "@/lib/utils";
import { createSessionAction } from "./actions";

const ICONS: Record<EditorialModeKey, LucideIcon> = {
  TOPIC: Sparkles,
  OUTLINE: ListTree,
  REFERENCES: FileSearch,
  REWRITE: FilePenLine,
  EXPAND: Maximize2,
  IMPROVE: SpellCheck2,
  SEO: Search,
};

const NEW: EditorialModeKey[] = ["TOPIC", "OUTLINE", "REFERENCES"];
const EXISTING: EditorialModeKey[] = ["REWRITE", "EXPAND", "IMPROVE", "SEO"];

/** Chọn chế độ và bắt đầu một phiên. Bài có sẵn có thể được chọn sẵn (?post=…). */
export function StartForm({ posts, defaultPostId, configured }: { posts: { id: string; title: string; status: string }[]; defaultPostId?: string; configured: boolean }) {
  const [mode, setMode] = React.useState<EditorialModeKey>(defaultPostId ? "IMPROVE" : "TOPIC");
  const [state, action, pending] = React.useActionState(createSessionAction, undefined);
  const needsPost = modeInfo[mode].needsPost;

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="mode" value={mode} />
      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium text-heading">Viết bài mới</legend>
        <div className="grid gap-3 md:grid-cols-3">
          {NEW.map((m) => (
            <ModeCard key={m} mode={m} selected={mode === m} onSelect={setMode} />
          ))}
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium text-heading">Làm việc với bài có sẵn</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {EXISTING.map((m) => (
            <ModeCard key={m} mode={m} selected={mode === m} onSelect={setMode} />
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        {needsPost ? (
          <Field label="Bài viết" htmlFor="postId" required>
            <Select id="postId" name="postId" defaultValue={defaultPostId ?? ""} required>
              <option value="" disabled>
                Chọn bài viết…
              </option>
              {posts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                  {p.status === "DRAFT" ? " (nháp)" : ""}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          <Field label="Chủ đề hoặc từ khoá" htmlFor="topic" required={mode === "TOPIC"} hint="Có thể chỉnh chi tiết (độc giả, giọng điệu, độ dài…) ở bước tiếp theo.">
            <Input id="topic" name="topic" maxLength={300} required={mode === "TOPIC"} placeholder="Ví dụ: chi phí thiết kế website cho doanh nghiệp nhỏ" autoComplete="off" />
          </Field>
        )}
        <Button type="submit" disabled={pending || !configured} className="md:mb-[1.625rem]">
          {pending ? "Đang tạo…" : "Bắt đầu"}
        </Button>
      </div>
      {state && !state.ok && (
        <p role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}
    </form>
  );
}

function ModeCard({ mode, selected, onSelect }: { mode: EditorialModeKey; selected: boolean; onSelect: (m: EditorialModeKey) => void }) {
  const Icon = ICONS[mode];
  return (
    <button
      type="button"
      onClick={() => onSelect(mode)}
      aria-pressed={selected}
      className={cn(
        "flex h-full flex-col items-start gap-2 rounded-lg border bg-surface p-4 text-left transition-colors hover:border-border-strong",
        selected ? "border-primary bg-primary-soft/40" : "border-border",
      )}
    >
      <Icon className={cn("size-5", selected ? "text-primary" : "text-muted-foreground")} aria-hidden />
      <span className="text-sm font-semibold text-heading">{modeInfo[mode].label}</span>
      <span className="text-[0.8125rem] leading-snug text-muted-foreground">{modeInfo[mode].description}</span>
    </button>
  );
}
