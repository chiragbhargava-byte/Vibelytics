"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { label: "Checks", href: "#checks" },
  { label: "Diff example", href: "#diff-proof" },
  { label: "Dashboard", href: "/dashboard" },
  { label: "Demo scan", href: "/scan" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#00000014] bg-[#FAFAFA]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5">
        <div className="flex items-center gap-8">
          <BrandLogo href="/" />
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-5 md:flex"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-[34px] items-center text-[14px] font-normal text-[#4D4D4D] transition-colors duration-150 hover:text-[#171717] vibe-focus"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          <Link href="/results">
            <Button variant="outline" size="sm">
              Sample report
            </Button>
          </Link>
          <a href="#audit-form">
            <Button size="sm">Test your build</Button>
          </a>
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[6px] bg-[#FFFFFF] text-[#171717] shadow-[0_0_0_1px_rgb(235,235,235)] hover:bg-[#F2F2F2] vibe-focus md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#00000014] bg-[#FFFFFF] px-5 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center rounded-[6px] px-3 text-[15px] text-[#4D4D4D] hover:bg-[#FAFAFA] hover:text-[#171717] vibe-focus"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t border-[#00000014] pt-3">
              <Link href="/results" onClick={() => setMobileOpen(false)}>
                <Button variant="outline" className="w-full">
                  Sample report
                </Button>
              </Link>
              <a href="#audit-form" onClick={() => setMobileOpen(false)}>
                <Button className="w-full">Test your build</Button>
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
