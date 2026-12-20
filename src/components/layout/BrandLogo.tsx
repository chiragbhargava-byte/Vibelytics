import Link from "next/link";
import { ShieldCheck } from "lucide-react";

interface BrandLogoProps {
  href?: string;
}

export function BrandLogo({ href = "/" }: BrandLogoProps) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] px-1 vibe-focus"
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#171717] text-[#FFFFFF]">
        <ShieldCheck className="h-3.5 w-3.5" />
      </span>
      <span className="text-[16px] font-medium tracking-[-0.02em] text-[#171717]">
        Vibelytics
      </span>
    </Link>
  );
}
