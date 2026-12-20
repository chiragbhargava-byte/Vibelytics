import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { SeverityLevel } from "@/types/audit";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function getHealthTone(score: number): {
  label: string;
  textClass: string;
  barClass: string;
  badgeClass: string;
} {
  if (score >= 85) {
    return {
      label: "Healthy",
      textClass: "text-[#14532d]",
      barClass: "bg-[#15803d]",
      badgeClass: "border-[#15803d]/25 bg-[#ecfdf3] text-[#14532d]",
    };
  }
  if (score >= 65) {
    return {
      label: "Needs Attention",
      textClass: "text-[#7c4a03]",
      barClass: "bg-[#a16207]",
      badgeClass: "border-[#a16207]/25 bg-[#fef6e6] text-[#7c4a03]",
    };
  }
  return {
    label: "At Risk",
    textClass: "text-[#912018]",
    barClass: "bg-[#b42318]",
    badgeClass: "border-[#b42318]/25 bg-[#fef3f2] text-[#912018]",
  };
}

export function getSeverityStyles(severity: SeverityLevel): {
  label: string;
  badgeClass: string;
  dotClass: string;
} {
  switch (severity) {
    case "critical":
      return {
        label: "Critical",
        badgeClass: "border-[#b42318]/25 bg-[#fef3f2] text-[#912018]",
        dotClass: "bg-[#b42318]",
      };
    case "high":
      return {
        label: "High",
        badgeClass: "border-[#9a3412]/25 bg-[#fff3eb] text-[#7c2d12]",
        dotClass: "bg-[#c2410c]",
      };
    case "medium":
      return {
        label: "Medium",
        badgeClass: "border-[#854d0e]/25 bg-[#fef6e6] text-[#713f12]",
        dotClass: "bg-[#a16207]",
      };
    case "low":
      return {
        label: "Low",
        badgeClass: "border-[#00000014] bg-[#EBEBEB] text-[#171717]",
        dotClass: "bg-[#4D4D4D]",
      };
    case "info":
      return {
        label: "Info",
        badgeClass: "border-[#00000014] bg-[#FFFFFF] text-[#4D4D4D]",
        dotClass: "bg-[#8F8F8F]",
      };
  }
}
