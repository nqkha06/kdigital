import Link from "next/link";
import { Check } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PricingPackageView } from "@/server/content/queries";
import { cn, formatVnd } from "@/lib/utils";

/** Thẻ gói giá dùng chung cho /pricing, trang chủ và /traffic. Gói "highlighted" nền navy. */
export function PricingCards({
  packages,
  ctaHref,
  ctaLabel = "Yêu cầu báo giá",
  emptyPriceLabel = "Báo giá theo phạm vi",
  className,
}: {
  packages: PricingPackageView[];
  ctaHref: (key: string) => string;
  ctaLabel?: string;
  emptyPriceLabel?: string;
  className?: string;
}) {
  if (packages.length === 0) {
    return <p className={cn("text-muted-foreground", className)}>Bảng giá đang được cập nhật. Vui lòng liên hệ để nhận báo giá.</p>;
  }
  return (
    <ul className={cn("grid gap-6", packages.length >= 3 ? "lg:grid-cols-3" : "md:grid-cols-2", className)}>
      {packages.map((tier) => (
        <li
          key={tier.id}
          className={cn(
            "flex flex-col rounded-xl border p-7",
            tier.highlighted ? "border-navy bg-navy text-navy-foreground shadow-lift lg:-my-3 lg:py-10" : "border-border bg-surface",
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className={cn("text-lg font-semibold", tier.highlighted && "text-white")}>{tier.name}</h3>
            {tier.highlighted && <Badge className="bg-tone-amber-solid text-navy">Đề xuất</Badge>}
          </div>
          <p className={cn("mt-1.5 text-sm", tier.highlighted ? "text-navy-foreground/70" : "text-muted-foreground")}>{tier.audience}</p>
          <p className={cn("mt-6 border-b pb-6", tier.highlighted ? "border-white/15" : "border-border")}>
            {tier.priceFrom !== null ? (
              <>
                <span className="text-sm opacity-70">Từ </span>
                <span className={cn("text-3xl font-semibold tracking-[-0.03em]", tier.highlighted ? "text-white" : "text-heading")}>
                  {formatVnd(tier.priceFrom)}
                </span>
                {tier.priceSuffix && <span className="text-sm opacity-70">{tier.priceSuffix}</span>}
              </>
            ) : (
              <span className={cn("text-xl font-semibold tracking-[-0.02em]", tier.highlighted ? "text-white" : "text-heading")}>{emptyPriceLabel}</span>
            )}
          </p>
          <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
            {tier.features.map((f) => (
              <li key={f} className="flex items-start gap-2.5">
                <Check className={cn("mt-0.5 size-4 shrink-0", tier.highlighted ? "text-tone-amber-solid" : "text-primary")} aria-hidden />
                {f}
              </li>
            ))}
          </ul>
          <Button asChild variant={tier.highlighted ? "inverse" : "secondary"} className="mt-8">
            <Link href={ctaHref(tier.key)}>{ctaLabel}</Link>
          </Button>
        </li>
      ))}
    </ul>
  );
}
