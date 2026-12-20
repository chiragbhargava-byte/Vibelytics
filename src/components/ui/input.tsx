import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError, type = "text", ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          "flex min-h-[42px] w-full rounded-[6px] border bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#171717] placeholder:text-[#4D4D4D]/70 transition-[border-color,background-color,box-shadow] duration-150 ease-[cubic-bezier(0.4,0,0.2,1)] vibe-focus disabled:cursor-not-allowed disabled:opacity-50",
          hasError
            ? "border-[#b42318] bg-[#fef3f2]"
            : "border-[#00000014] shadow-[0_1px_2px_0_rgba(0,0,0,0.03)] hover:border-[#171717]/30",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
