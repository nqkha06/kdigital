import type { LeadStatus, LeadType } from "@/generated/prisma/enums";
import { budgetOptions, featureOptions, timelineOptions, websiteTypes } from "@/content/estimator";
import { trafficGoals, trafficPackages, trafficVolumes } from "@/content/traffic";
import { pricingTiers } from "@/content/home";

export const LEAD_STATUSES = ["NEW", "IN_PROGRESS", "QUOTED", "WON", "LOST", "SPAM"] as const satisfies readonly LeadStatus[];

export const statusLabels: Record<LeadStatus, string> = {
  NEW: "Mới",
  IN_PROGRESS: "Đang trao đổi",
  QUOTED: "Đã báo giá",
  WON: "Thành công",
  LOST: "Không thành",
  SPAM: "Spam",
};

export const statusTone: Record<LeadStatus, string> = {
  NEW: "bg-primary-soft text-primary",
  IN_PROGRESS: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  QUOTED: "bg-violet-500/12 text-violet-700 dark:text-violet-300",
  WON: "bg-success/12 text-success",
  LOST: "bg-surface-2 text-muted-foreground",
  SPAM: "bg-danger/10 text-danger",
};

export const typeLabels: Record<LeadType, string> = { QUOTE: "Báo giá", CONTACT: "Liên hệ" };

const lookup = (list: readonly { id: string; label: string }[]) => (id: string | null | undefined) =>
  id ? (list.find((o) => o.id === id)?.label ?? id) : null;

export const labelWebsiteType = lookup(websiteTypes);
export const labelFeature = lookup(featureOptions);
export const labelTimeline = lookup(timelineOptions);
export const labelBudget = lookup(budgetOptions);
export const labelTrafficGoal = lookup(trafficGoals);
export const labelTrafficVolume = lookup(trafficVolumes);
export const labelPackage = (id: string | null | undefined) => {
  if (!id) return null;
  if (id.startsWith("template:")) return `Mẫu: ${id.slice(9)}`;
  return pricingTiers.find((t) => t.id === id)?.name ?? trafficPackages.find((p) => p.id === id)?.name ?? id;
};
