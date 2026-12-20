"use client";

import * as React from "react";
import Link from "next/link";
import { Activity } from "lucide-react";
import { ApplicationHealthCard } from "@/components/dashboard/ApplicationHealthCard";
import { KpiCards } from "@/components/dashboard/KpiCards";
import { RecentScansTable } from "@/components/dashboard/RecentScansTable";
import { TopFindingsPreview } from "@/components/dashboard/TopFindingsPreview";
import { AuditInputForm } from "@/components/landing/AuditInputForm";
import { AppShell } from "@/components/layout/AppShell";
import { DemoModeBanner } from "@/components/layout/DemoModeBanner";
import { Button } from "@/components/ui/button";
import { Tabs, type TabOption } from "@/components/ui/tabs";
import type { DashboardSummary } from "@/types/audit";

type DashboardTab = "overview" | "scans" | "findings";

interface DashboardViewProps {
  summary: DashboardSummary;
  submittedRepo?: string;
  submittedUrl?: string;
}

export function DashboardView({
  summary,
  submittedRepo,
  submittedUrl,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = React.useState<DashboardTab>("overview");

  const tabs: TabOption<DashboardTab>[] = [
    { id: "overview", label: "Overview" },
    { id: "scans", label: "Scans", count: summary.recentScans.length },
    {
      id: "findings",
      label: "Priority Findings",
      count: summary.topFindings.length,
    },
  ];

  return (
    <AppShell
      title="Dashboard"
      subtitle="Application health and demo audit telemetry"
      actions={
        <div className="flex items-center gap-2">
          <Link href="/scan">
            <Button size="sm" variant="secondary">
              <Activity className="h-3.5 w-3.5" />
              Demo Scan
            </Button>
          </Link>
        </div>
      }
    >
      <div className="mx-auto max-w-7xl space-y-5">
        <DemoModeBanner source={summary.source} />

        {/* Inline Demo Scan Launcher with URL & Repo Validation */}
        <AuditInputForm
          targetRoute="/scan"
          initialRepo={submittedRepo ?? ""}
          initialUrl={submittedUrl ?? ""}
          title="Start New Demo Scan"
          submitLabel="Start Demo Scan"
          compact
        />

        <KpiCards summary={summary} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs options={tabs} value={activeTab} onChange={setActiveTab} />
        </div>

        {activeTab === "overview" && (
          <div className="space-y-5">
            <div className="grid gap-5 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <ApplicationHealthCard summary={summary} />
              </div>
              <div className="lg:col-span-7">
                <TopFindingsPreview findings={summary.topFindings} />
              </div>
            </div>
            <RecentScansTable scans={summary.recentScans} />
          </div>
        )}

        {activeTab === "scans" && (
          <RecentScansTable scans={summary.recentScans} />
        )}

        {activeTab === "findings" && (
          <TopFindingsPreview findings={summary.topFindings} />
        )}
      </div>
    </AppShell>
  );
}
