import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Nút dùng chung toàn site. Bán kính 8px; cao 36 / 44 / 52px.
 * primary: hành động chính (một nút mỗi khu vực) · dark: hành động chính trên nền sáng cạnh ảnh sản phẩm
 * secondary: viền · ghost: không nền · inverse*: trên nền navy · link: chữ.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md font-semibold transition-[background-color,border-color,color,box-shadow] duration-150 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover",
        dark: "bg-heading text-background hover:bg-heading/85",
        secondary: "border border-border-strong bg-surface text-heading hover:border-heading/50 active:bg-surface-2",
        ghost: "text-heading hover:bg-surface-2",
        inverse: "bg-white text-navy hover:bg-white/90",
        "inverse-outline": "border border-white/25 text-white hover:border-white/50 hover:bg-white/5",
        link: "h-auto px-0 text-primary underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-3.5 text-sm",
        md: "h-11 px-5 text-[0.9375rem]",
        lg: "h-[3.25rem] px-6 text-base",
        icon: "size-10",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  /** Render phần tử con (ví dụ <Link>) với style của button. */
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { buttonVariants };
