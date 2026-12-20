"use client";

import type { SeverityLevel } from "@/types/audit";

type MainSeverity = Exclude<SeverityLevel, "info">;

interface SeveritySummaryCardsProps {
  counts: Record<MainSeverity, number>;
  selectedSeverity: MainSeverity | "all";
  onSelectSeverity: (severity: MainSeverity | "all") => void;
}

const SEVERITY_ITEMS: {
  id: MainSeverity;
  label: string;
  dotClass: string;
}[] = [
  { id: "critical", label: "Critical", dotClass: "bg-[#b42318]" },
  { id: "high", label: "High", dotClass: "bg-[#c2410c]" },
  { id: "medium", label: "Medium", dotClass: "bg-[#a16207]" },
  { id: "low", label: "Low", dotClass: "bg-[#4D4D4D]" },
];

export function SeveritySummaryCards({
  counts,
  selectedSeverity,
  onSelectSeverity,
}: SeveritySummaryCardsProps) {
  return (
    <div className="vercel-card grid grid-cols-2 divide-y divide-[#00000014] overflow-hidden lg:grid-cols-4 lg:divide-x lg:divide-y-0">
      {SEVERITY_ITEMS.map((item) => {
        const isSelected = selectedSeverity === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectSeverity(isSelected ? "all" : item.id)}
            aria-pressed={isSelected}
            className={`flex flex-col justify-between p-4 text-left transition-colors cursor-pointer vibe-focus sm:p-5 ${
              isSelected
                ? "bg-[#EBEBEB]/70"
                : "bg-[#FFFFFF] hover:bg-[#FAFAFA]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[13px] text-[#4D4D4D]">
                <span className={`h-2 w-2 rounded-full ${item.dotClass}`} />
                {item.label}
              </span>
              {isSelected && (
                <span className="font-mono text-[11px] font-medium text-[#0068D6]">
                  ACTIVE
                </span>
              )}
            </div>

            <p className="mt-2 font-mono text-2xl font-medium tracking-tight text-[#171717] tabular-nums">
              {counts[item.id]}
            </p>
          </button>
        );
      })}
    </div>
  );
}
