import { getHealthTone } from "@/lib/utils";
import type { DashboardSummary } from "@/types/audit";

interface KpiCardsProps {
  summary: DashboardSummary;
}

export function KpiCards({ summary }: KpiCardsProps) {
  const healthTone = getHealthTone(summary.averageHealthScore);

  const metrics = [
    {
      label: "Total Scans",
      value: summary.totalScans.toString(),
      meta: `+${summary.scansDeltaPercent}% last 30d`,
    },
    {
      label: "Open Issues",
      value: summary.totalIssuesDetected.toString(),
      meta: `${summary.criticalHighIssues} critical / high`,
    },
    {
      label: "Health Score",
      value: `${summary.averageHealthScore}/100`,
      meta: `${healthTone.label} (+${summary.healthDeltaPoints} pts)`,
      valueClass: healthTone.textClass,
    },
    {
      label: "Resolved",
      value: summary.resolvedIssuesCount.toString(),
      meta: "Verified in recent commits",
    },
  ];

  return (
    <div className="vercel-card grid grid-cols-2 divide-y divide-[#00000014] overflow-hidden lg:grid-cols-4 lg:divide-x lg:divide-y-0">
      {metrics.map((item) => (
        <div key={item.label} className="p-4 sm:p-5">
          <p className="text-[13px] text-[#4D4D4D]">{item.label}</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-medium tracking-tight tabular-nums ${
              item.valueClass ?? "text-[#171717]"
            }`}
          >
            {item.value}
          </p>
          <p className="mt-1 text-[12px] text-[#4D4D4D]">{item.meta}</p>
        </div>
      ))}
    </div>
  );
}
