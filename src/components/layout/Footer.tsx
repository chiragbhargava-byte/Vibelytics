import Link from "next/link";
import { BrandLogo } from "@/components/layout/BrandLogo";

export function Footer() {
  return (
    <footer className="border-t border-[#00000014] bg-[#FAFAFA] py-8">
      <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <BrandLogo href="/" />
          <span className="text-[14px] text-[#4D4D4D]">
            Codebase &amp; deployment auditor
          </span>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-5 text-[14px] text-[#4D4D4D]"
        >
          <Link
            href="/dashboard"
            className="inline-flex min-h-[34px] items-center rounded-[6px] px-1 hover:text-[#171717] vibe-focus"
          >
            Dashboard
          </Link>
          <Link
            href="/scan"
            className="inline-flex min-h-[34px] items-center rounded-[6px] px-1 hover:text-[#171717] vibe-focus"
          >
            Scan Progress
          </Link>
          <Link
            href="/results"
            className="inline-flex min-h-[34px] items-center rounded-[6px] px-1 hover:text-[#171717] vibe-focus"
          >
            Results
          </Link>
        </nav>
      </div>
    </footer>
  );
}
