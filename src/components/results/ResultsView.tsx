"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  Check,
  ChevronRight,
  Copy,
  FileCode2,
  FilterX,
  GitBranch,
  Globe,
  Search,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DemoModeBanner } from "@/components/layout/DemoModeBanner";
import { FindingDetailPanel } from "@/components/results/FindingDetailPanel";
import { SeveritySummaryCards } from "@/components/results/SeveritySummaryCards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, type TabOption } from "@/components/ui/tabs";
import { getSeverityStyles } from "@/lib/utils";
import type {
  AnalysisEngineId,
  AuditFinding,
  DataSourceMode,
  SeverityLevel,
} from "@/types/audit";

type CategoryFilter = "all" | AnalysisEngineId;
type MainSeverity = Exclude<SeverityLevel, "info">;

interface ResultsViewProps {
  findings: AuditFinding[];
  source: DataSourceMode;
  scanId?: string;
  repoUrl?: string;
  websiteUrl?: string;
}

export function ResultsView({
  findings,
  source,
  scanId,
  repoUrl,
  websiteUrl,
}: ResultsViewProps) {
  const [selectedCategory, setSelectedCategory] =
    React.useState<CategoryFilter>("all");
  const [selectedSeverity, setSelectedSeverity] = React.useState<
    MainSeverity | "all"
  >("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [activeFinding, setActiveFinding] =
    React.useState<AuditFinding | null>(null);
  const [copiedSummary, setCopiedSummary] = React.useState(false);
  const [copyError, setCopyError] = React.useState<string | null>(null);

  const severityCounts = React.useMemo(() => {
    const counts: Record<MainSeverity, number> = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    };
    for (const f of findings) {
      if (f.severity !== "info") {
        counts[f.severity] += 1;
      }
    }
    return counts;
  }, [findings]);

  const categoryCounts = React.useMemo(() => {
    const counts: Record<AnalysisEngineId, number> = {
      ui: 0,
      backend: 0,
      database: 0,
      security: 0,
    };
    for (const f of findings) {
      counts[f.engine] += 1;
    }
    return counts;
  }, [findings]);

  const categoryTabs: TabOption<CategoryFilter>[] = [
    { id: "all", label: "All", count: findings.length },
    { id: "ui", label: "UI", count: categoryCounts.ui },
    { id: "backend", label: "Backend", count: categoryCounts.backend },
    { id: "database", label: "Database", count: categoryCounts.database },
    { id: "security", label: "Security", count: categoryCounts.security },
  ];

  const filteredFindings = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return findings.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.engine === selectedCategory;
      const matchesSeverity =
        selectedSeverity === "all" || item.severity === selectedSeverity;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        (item.evidence.filePath?.toLowerCase().includes(q) ?? false);

      return matchesCategory && matchesSeverity && matchesQuery;
    });
  }, [findings, selectedCategory, selectedSeverity, searchQuery]);

  const visibleSeverityCounts = React.useMemo(() => {
    const counts: Record<MainSeverity, number> = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    };
    for (const f of filteredFindings) {
      if (f.severity !== "info") {
        counts[f.severity] += 1;
      }
    }
    return counts;
  }, [filteredFindings]);

  const hasFilters =
    selectedCategory !== "all" ||
    selectedSeverity !== "all" ||
    searchQuery.trim().length > 0;

  function clearFilters() {
    setSelectedCategory("all");
    setSelectedSeverity("all");
    setSearchQuery("");
  }

  async function handleCopyReportSummary() {
    setCopyError(null);
    const lines: string[] = [
      "Vibelytics Demo Analysis Report (Demo Data)",
      ...(repoUrl ? [`Repository: ${repoUrl}`] : []),
      ...(websiteUrl ? [`Deployment: ${websiteUrl}`] : []),
      ...(scanId ? [`Demo Scan ID: ${scanId}`] : []),
      `Visible Findings: ${filteredFindings.length} (Critical: ${visibleSeverityCounts.critical}, High: ${visibleSeverityCounts.high}, Medium: ${visibleSeverityCounts.medium}, Low: ${visibleSeverityCounts.low})`,
    ];

    if (hasFilters) {
      lines.push(
        `Active Filters: category=${selectedCategory}, severity=${selectedSeverity}${
          searchQuery.trim() ? `, query="${searchQuery.trim()}"` : ""
        }`
      );
    }

    lines.push("", "Findings:");
    if (filteredFindings.length === 0) {
      lines.push("- No findings match the current filters.");
    } else {
      for (const f of filteredFindings) {
        const loc = f.evidence.filePath
          ? ` (${f.evidence.filePath}${
              f.evidence.lineRange ? `:${f.evidence.lineRange}` : ""
            })`
          : "";
        lines.push(
          `- [${f.severity.toUpperCase()}] [${f.engine.toUpperCase()}] ${f.title}${loc}`
        );
      }
    }

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      setCopyError("Unable to copy to clipboard in this browser context.");
    }
  }

  const activeFilterSummary = [
    selectedSeverity !== "all" ? `severity "${selectedSeverity}"` : null,
    selectedCategory !== "all" ? `category "${selectedCategory}"` : null,
    searchQuery.trim() ? `query "${searchQuery.trim()}"` : null,
  ]
    .filter(Boolean)
    .join(", ");

  const isLive = source === "api";

  return (
    <AppShell
      title={isLive ? "Analysis Report" : "Demo Analysis Report"}
      subtitle={
        scanId
          ? `${isLive ? "Findings for scan" : "Sample findings for demo scan"} ${scanId}`
          : `${isLive ? "Findings" : "Sample findings"} across UI, Backend, Database, and Security`
      }
      actions={
        <div className="flex items-center gap-2">
          <Badge variant="default" className="hidden sm:inline-flex">
            {isLive ? "Live Audit" : "Demo Data"}
          </Badge>
          <Button
            size="sm"
            variant="outline"
            onClick={handleCopyReportSummary}
          >
            {copiedSummary ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#15803d]" />
                Copied summary
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy report summary
              </>
            )}
          </Button>
          <Link href="/scan">
            <Button size="sm" variant="outline">
              <Activity className="h-3.5 w-3.5" />
              {isLive ? "New Scan" : "Demo Scan"}
            </Button>
          </Link>
        </div>
      }
    >
      <div className="mx-auto max-w-7xl space-y-5">
        <DemoModeBanner source={source} />

        {(repoUrl || websiteUrl) && (
          <div className="vercel-card flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[13px]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[12px] text-[#171717]">
              {repoUrl && (
                <span className="inline-flex items-center gap-1.5">
                  <GitBranch className="h-3 w-3 text-[#4D4D4D]" />
                  {repoUrl.replace(/^https?:\/\//, "")}
                </span>
              )}
              {websiteUrl && (
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-3 w-3 text-[#4D4D4D]" />
                  {websiteUrl.replace(/^https?:\/\//, "")}
                </span>
              )}
            </div>
            <span className="text-[12px] text-[#4D4D4D]">
              Showing consistent demo findings for target preview
            </span>
          </div>
        )}

        {copyError && (
          <p
            role="alert"
            className="rounded-[6px] border border-[#b42318]/30 bg-[#fef3f2] px-3 py-2 text-[13px] text-[#912018]"
          >
            {copyError}
          </p>
        )}

        <SeveritySummaryCards
          counts={severityCounts}
          selectedSeverity={selectedSeverity}
          onSelectSeverity={setSelectedSeverity}
        />

        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <Tabs
            options={categoryTabs}
            value={selectedCategory}
            onChange={setSelectedCategory}
          />

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#4D4D4D]" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search findings or files..."
                aria-label="Search demo findings"
                className="min-h-[36px] pl-8 text-[13px]"
              />
            </div>

            {hasFilters && (
              <Button size="sm" variant="ghost" onClick={clearFilters}>
                <FilterX className="h-3.5 w-3.5" />
                Clear filters
              </Button>
            )}
          </div>
        </div>

        {filteredFindings.length === 0 ? (
          <div className="vercel-card flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
            <p className="text-[15px] font-medium text-[#171717]">
              No demo findings match the active filters
            </p>
            <p className="max-w-md text-[14px] text-[#4D4D4D]">
              {activeFilterSummary
                ? `Active filters: ${activeFilterSummary}. Try clearing one or more filters to view sample findings.`
                : "Try adjusting your search or filter criteria."}
            </p>
            <Button size="sm" variant="outline" onClick={clearFilters}>
              <FilterX className="h-3.5 w-3.5" />
              Clear all filters
            </Button>
          </div>
        ) : (
          <div className="vercel-card divide-y divide-[#00000014] overflow-hidden">
            {filteredFindings.map((finding) => {
              const sev = getSeverityStyles(finding.severity);
              return (
                <button
                  key={finding.id}
                  type="button"
                  onClick={() => setActiveFinding(finding)}
                  className="group flex w-full flex-col justify-between gap-3 bg-[#FFFFFF] p-4 text-left transition-colors hover:bg-[#FAFAFA] sm:flex-row sm:items-center sm:px-5 cursor-pointer vibe-focus"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-[4px] border px-1.5 py-0.5 text-[11px] font-medium ${sev.badgeClass}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${sev.dotClass}`}
                        />
                        {sev.label}
                      </span>
                      <Badge
                        variant="default"
                        className="uppercase text-[11px]"
                      >
                        {finding.engine}
                      </Badge>
                      {finding.confidence && (
                        <span className="font-mono text-[12px] text-[#4D4D4D]">
                          {finding.confidence}% conf
                        </span>
                      )}
                    </div>

                    <h3 className="text-[15px] font-medium text-[#171717]">
                      {finding.title}
                    </h3>
                    <p className="line-clamp-1 text-[14px] text-[#4D4D4D]">
                      {finding.summary}
                    </p>

                    {finding.evidence.filePath && (
                      <div className="flex items-center gap-1.5 font-mono text-[12px] text-[#4D4D4D]">
                        <FileCode2 className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {finding.evidence.filePath}
                          {finding.evidence.lineRange
                            ? `:${finding.evidence.lineRange}`
                            : ""}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1 text-[13px] font-medium text-[#4D4D4D] group-hover:text-[#171717]">
                    <span>Details</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <FindingDetailPanel
        finding={activeFinding}
        onClose={() => setActiveFinding(null)}
      />
    </AppShell>
  );
}
