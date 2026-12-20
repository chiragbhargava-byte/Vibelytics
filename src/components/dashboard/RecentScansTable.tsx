"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, GitBranch, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatRelativeTime, getHealthTone } from "@/lib/utils";
import type { ScanRecord } from "@/types/audit";

interface RecentScansTableProps {
  scans: ScanRecord[];
}

export function RecentScansTable({ scans }: RecentScansTableProps) {
  const [query, setQuery] = React.useState("");
  const [healthFilter, setHealthFilter] = React.useState<
    "all" | "healthy" | "risk"
  >("all");

  const filtered = React.useMemo(() => {
    return scans.filter((scan) => {
      const matchesQuery =
        !query.trim() ||
        scan.projectName.toLowerCase().includes(query.toLowerCase()) ||
        scan.repoUrl.toLowerCase().includes(query.toLowerCase()) ||
        scan.websiteUrl.toLowerCase().includes(query.toLowerCase());

      const matchesHealth =
        healthFilter === "all" ||
        (healthFilter === "healthy" && scan.healthScore >= 80) ||
        (healthFilter === "risk" && scan.healthScore < 80);

      return matchesQuery && matchesHealth;
    });
  }, [scans, query, healthFilter]);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 border-b border-[#00000014] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Recent Scans (Demo)</CardTitle>
          <CardDescription>
            Sample repository and deployment audits
          </CardDescription>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-52">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#4D4D4D]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter projects..."
              className="min-h-[34px] pl-8 text-[13px]"
            />
          </div>

          <div className="inline-flex rounded-[6px] bg-[#EBEBEB] p-0.5 text-[13px]">
            {(
              [
                { id: "all", label: "All" },
                { id: "risk", label: "Needs Review" },
                { id: "healthy", label: "Healthy" },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setHealthFilter(btn.id)}
                className={`rounded-[4px] px-2.5 py-1 transition-colors cursor-pointer vibe-focus ${
                  healthFilter === btn.id
                    ? "bg-[#FFFFFF] text-[#171717] shadow-[0_1px_2px_0_rgba(0,0,0,0.06)]"
                    : "text-[#4D4D4D] hover:text-[#171717]"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-[14px] text-[#4D4D4D]">
            No scans match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#00000014] text-[12px] font-medium text-[#4D4D4D]">
                  <th className="px-5 py-3">Project</th>
                  <th className="hidden px-4 py-3 md:table-cell">Branch</th>
                  <th className="hidden px-4 py-3 lg:table-cell">Deployment</th>
                  <th className="px-4 py-3">Issues</th>
                  <th className="px-4 py-3 text-right">Health</th>
                  <th className="hidden px-4 py-3 text-right sm:table-cell">
                    Time
                  </th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#00000014]">
                {filtered.map((scan) => {
                  const tone = getHealthTone(scan.healthScore);
                  return (
                    <tr
                      key={scan.id}
                      className="transition-colors hover:bg-[#FAFAFA]"
                    >
                      <td className="px-5 py-3.5 font-medium text-[#171717]">
                        {scan.projectName}
                      </td>
                      <td className="hidden px-4 py-3.5 md:table-cell">
                        <span className="inline-flex items-center gap-1 font-mono text-[12px] text-[#4D4D4D]">
                          <GitBranch className="h-3 w-3 text-[#4D4D4D]" />
                          {scan.branch}
                        </span>
                      </td>
                      <td className="hidden max-w-[200px] truncate px-4 py-3.5 font-mono text-[12px] text-[#4D4D4D] lg:table-cell">
                        {scan.websiteUrl.replace(/^https?:\/\//, "")}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                          {scan.severityCounts.critical > 0 && (
                            <Badge variant="destructive">
                              {scan.severityCounts.critical} Crit
                            </Badge>
                          )}
                          {scan.severityCounts.high > 0 && (
                            <Badge variant="warning">
                              {scan.severityCounts.high} High
                            </Badge>
                          )}
                          <span className="text-[#4D4D4D]">
                            {scan.totalIssues}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        <span className={tone.textClass}>
                          {scan.healthScore}
                        </span>
                        <span className="text-[#8F8F8F]">/100</span>
                      </td>
                      <td className="hidden px-4 py-3.5 text-right text-[#4D4D4D] sm:table-cell">
                        {formatRelativeTime(scan.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/results?scanId=${scan.id}`}
                          className="inline-flex items-center gap-1 rounded-[6px] bg-[#FFFFFF] px-2.5 py-1 text-[12px] font-medium text-[#171717] shadow-[0_0_0_1px_rgb(235,235,235)] transition-colors hover:bg-[#F2F2F2] vibe-focus"
                        >
                          Inspect
                          <ArrowUpRight className="h-3 w-3 text-[#4D4D4D]" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
