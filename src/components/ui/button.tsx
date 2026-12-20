import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[6px] text-[14px] font-medium vibe-focus disabled:pointer-events-none disabled:opacity-50 cursor-pointer transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.4,0,0.2,1)]",
  {
    variants: {
      variant: {
        default: "vibe-btn-primary",
        onField: "vibe-btn-on-field",
        secondary:
          "bg-[#FFFFFF] text-[#171717] shadow-[0_0_0_1px_rgb(235,235,235)] hover:bg-[#F2F2F2] active:scale-[0.98]",
        outline:
          "bg-[#FFFFFF] text-[#171717] shadow-[0_0_0_1px_rgb(235,235,235)] hover:bg-[#F2F2F2] active:scale-[0.98]",
        ghost:
          "text-[#4D4D4D] hover:text-[#171717] hover:bg-[#EBEBEB]/60 active:scale-[0.98]",
      },
      size: {
        default: "min-h-[40px] px-3.5 py-2",
        sm: "min-h-[34px] px-3 text-[14px]",
        lg: "min-h-[44px] px-4 text-[14px]",
        icon: "h-[40px] w-[40px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
