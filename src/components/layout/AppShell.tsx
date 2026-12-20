"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  FileSearch,
  Home,
  LayoutDashboard,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { cn } from "@/lib/utils";

const SIDEBAR_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Scan Progress", href: "/scan", icon: Activity },
  { label: "Audit Results", href: "/results", icon: FileSearch },
  { label: "Home", href: "/", icon: Home },
];

interface AppShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({ title, subtitle, actions, children }: AppShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-1">
          <BrandLogo href="/" />
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[6px] text-[#4D4D4D] hover:bg-[#EBEBEB]/60 hover:text-[#171717] vibe-focus lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex min-h-[40px] items-center gap-2.5 rounded-[6px] px-3 py-2 text-[14px] font-medium transition-colors duration-150 vibe-focus",
                  active
                    ? "bg-[#171717] text-[#FFFFFF]"
                    : "text-[#4D4D4D] hover:bg-[#EBEBEB]/70 hover:text-[#171717]"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="rounded-[6px] bg-[#FAFAFA] p-3.5 shadow-[0_0_0_1px_rgb(235,235,235)]">
        <p className="text-[14px] font-medium text-[#171717]">API Contract</p>
        <p className="mt-1 text-[13px] leading-snug text-[#4D4D4D]">
          FastAPI client in{" "}
          <code className="font-mono text-[12px] text-[#171717]">
            src/lib/api/client.ts
          </code>
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAFAFA] text-[#171717]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-[#00000014] bg-[#FFFFFF] lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#171717]/30"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 border-r border-[#00000014] bg-[#FFFFFF] shadow-xl">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-[#00000014] bg-[#FAFAFA]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[6px] bg-[#FFFFFF] text-[#171717] shadow-[0_0_0_1px_rgb(235,235,235)] hover:bg-[#F2F2F2] vibe-focus lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[16px] font-medium tracking-[-0.02em] text-[#171717]">
                {title}
              </h1>
              {subtitle && (
                <p className="truncate text-[14px] text-[#4D4D4D]">{subtitle}</p>
              )}
            </div>
          </div>

          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
