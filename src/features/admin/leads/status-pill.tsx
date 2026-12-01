import type { LeadStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";
import { statusLabels, statusTone } from "./labels";

export function StatusPill({ status }: { status: LeadStatus }) {
  return (
    <span className={cn("inline-flex shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", statusTone[status])}>
      {statusLabels[status]}
    </span>
  );
}
