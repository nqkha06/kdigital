"use client";

import { AlertCircle, Loader2, RotateCcw, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { JOB_LABELS } from "@/lib/editorial/labels";
import type { JobView } from "@/lib/editorial/types";
import { cn } from "@/lib/utils";
import { isActive } from "./client";
import { useStudio } from "./context";


/** Trạng thái một tác vụ: tiến độ, bước hiện tại, huỷ; khi lỗi: lý do + chạy lại. */
export function JobStatus({ job, className, compact = false }: { job: JobView | null; className?: string; compact?: boolean }) {
  const { cancel, retry } = useStudio();
  if (!job) return null;
  const running = isActive(job);
  if (!running && job.status !== "FAILED") return null;
  return (
    <div role="status" aria-live="polite" className={cn("rounded-lg border p-3 text-sm", job.status === "FAILED" ? "border-danger/30 bg-danger/5" : "border-border bg-surface", className)}>
      <div className="flex items-start gap-2.5">
        {running ? <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-primary" aria-hidden /> : <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />}
        <div className="min-w-0 flex-1">
          <p className="font-medium text-heading">
            {JOB_LABELS[job.kind] ?? job.kind}
            {running && job.status === "QUEUED" && job.attempts > 0 ? " — đang chờ thử lại" : ""}
            {job.status === "FAILED" ? " không thành công" : ""}
          </p>
          <p className={cn("mt-0.5 text-[0.8125rem]", job.status === "FAILED" ? "text-danger" : "text-muted-foreground")}>
            {job.status === "FAILED" ? job.errorMessage : job.stage}
          </p>
          {running && !compact && (
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
              <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${Math.max(4, job.progress)}%` }} />
            </div>
          )}
        </div>
        {running ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => void cancel(job.id)} aria-label={`Huỷ ${JOB_LABELS[job.kind] ?? ""}`}>
            <X aria-hidden />
            Huỷ
          </Button>
        ) : (
          job.errorCode !== "BUDGET_EXCEEDED" &&
          job.errorCode !== "NOT_CONFIGURED" && (
            <Button type="button" variant="secondary" size="sm" onClick={() => void retry(job.id)}>
              <RotateCcw aria-hidden />
              Chạy lại
            </Button>
          )
        )}
      </div>
    </div>
  );
}
