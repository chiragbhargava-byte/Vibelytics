import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[12px] font-medium leading-[1.4]",
  {
    variants: {
      variant: {
        default: "border-[#00000014] bg-[#EBEBEB] text-[#171717]",
        blue: "border-[#0068D6]/25 bg-[#0068D6]/10 text-[#0052ab]",
        secondary: "border-[#00000014] bg-[#FFFFFF] text-[#4D4D4D]",
        success: "border-[#15803d]/25 bg-[#ecfdf3] text-[#14532d]",
        warning: "border-[#a16207]/25 bg-[#fef6e6] text-[#7c4a03]",
        destructive: "border-[#b42318]/25 bg-[#fef3f2] text-[#912018]",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
