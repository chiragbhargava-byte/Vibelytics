import { Database, Layout, Lock, Server } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getHealthTone } from "@/lib/utils";
import type { AnalysisEngineId, DashboardSummary } from "@/types/audit";

const ENGINE_META: Record<
  AnalysisEngineId,
  { label: string; icon: typeof Layout }
> = {
  ui: { label: "UI & Accessibility", icon: Layout },
  backend: { label: "Backend & APIs", icon: Server },
  database: { label: "Database & Schema", icon: Database },
  security: { label: "Security & Secrets", icon: Lock },
};

interface ApplicationHealthCardProps {
  summary: DashboardSummary;
}

export function ApplicationHealthCard({ summary }: ApplicationHealthCardProps) {
  const tone = getHealthTone(summary.averageHealthScore);
  const engines = Object.entries(summary.engineAverages) as [
    AnalysisEngineId,
    { score: number; openIssues: number; trend: number }
  ][];

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-[#00000014] pb-4">
        <div>
          <CardTitle>Engine Health</CardTitle>
          <CardDescription>Demo averages across four analyzers</CardDescription>
        </div>
        <span className={`font-mono text-[13px] font-medium ${tone.textClass}`}>
          {summary.averageHealthScore}/100
        </span>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        {engines.map(([engineId, stats]) => {
          const meta = ENGINE_META[engineId];
          const Icon = meta.icon;
          return (
            <div key={engineId} className="space-y-1.5">
              <div className="flex items-center justify-between text-[13px]">
                <div className="flex items-center gap-2 text-[#171717]">
                  <Icon className="h-3.5 w-3.5 text-[#4D4D4D]" />
                  <span>{meta.label}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[12px] tabular-nums">
                  <span className="text-[#4D4D4D]">{stats.openIssues} open</span>
                  <span className="text-[#171717]">{stats.score}%</span>
                </div>
              </div>
              <Progress value={stats.score} />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
