import Link from "next/link";
import { BrandLogo } from "@/components/layout/BrandLogo";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-black py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-3">
          <BrandLogo href="/" />
          <span className="text-xs text-zinc-600">•</span>
          <p className="text-xs text-zinc-500">
            Codebase &amp; deployment auditor
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-500">
          <Link href="/dashboard" className="hover:text-zinc-200 transition-colors">
            Dashboard
          </Link>
          <Link href="/scan" className="hover:text-zinc-200 transition-colors">
            Scan Progress
          </Link>
          <Link href="/results" className="hover:text-zinc-200 transition-colors">
            Results
          </Link>
        </div>
      </div>
    </footer>
  );
}
