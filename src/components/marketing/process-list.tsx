import { processSteps } from "@/content/home";
import { toneCycle, tones } from "@/lib/tones";
import { cn } from "@/lib/utils";

/** Danh sách 5 bước triển khai — dùng ở trang chủ và trang dịch vụ. */
export function ProcessList({ className }: { className?: string }) {
  return (
        <ol className={cn("grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-5", className)}>
          {processSteps.map((step, i) => (
            <li key={step.title} className="relative flex flex-col gap-4 bg-surface p-6 pt-7">
              <span aria-hidden className={cn("absolute inset-x-0 top-0 h-1", tones[toneCycle[i % toneCycle.length]].bar)} />
              <div className="flex items-baseline justify-between gap-3">
                <span className={cn("text-3xl font-semibold tracking-[-0.03em] tabular-nums", tones[toneCycle[i % toneCycle.length]].fg)}>{i + 1}</span>
              </div>
              <h3 className="font-semibold leading-snug">{step.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
  );
}
