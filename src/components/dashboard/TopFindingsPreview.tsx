import Link from "next/link";
import { ArrowRight, FileCode2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSeverityStyles } from "@/lib/utils";
import type { AuditFinding } from "@/types/audit";

interface TopFindingsPreviewProps {
  findings: AuditFinding[];
}

export function TopFindingsPreview({ findings }: TopFindingsPreviewProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-[#00000014] pb-4">
        <div>
          <CardTitle>Priority Findings (Demo)</CardTitle>
          <CardDescription>
            Highest-impact issues from sample audits
          </CardDescription>
        </div>
        <Link
          href="/results"
          className="inline-flex items-center gap-1 text-[13px] font-medium text-[#4D4D4D] transition-colors hover:text-[#171717] vibe-focus rounded-[4px]"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>

      <CardContent className="divide-y divide-[#00000014] p-0">
        {findings.map((finding) => {
          const sev = getSeverityStyles(finding.severity);
          return (
            <Link
              key={finding.id}
              href={`/results?scanId=${finding.scanId}`}
              className="block px-5 py-3.5 transition-colors hover:bg-[#FAFAFA] vibe-focus"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-[4px] border px-1.5 py-0.5 text-[11px] font-medium ${sev.badgeClass}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${sev.dotClass}`}
                    />
                    {sev.label}
                  </span>
                  <Badge variant="default" className="uppercase text-[11px]">
                    {finding.engine}
                  </Badge>
                </div>
                {finding.cwe && (
                  <span className="font-mono text-[11px] text-[#4D4D4D]">
                    {finding.cwe}
                  </span>
                )}
              </div>

              <p className="mt-1.5 text-[14px] font-medium text-[#171717]">
                {finding.title}
              </p>

              {finding.evidence.filePath && (
                <div className="mt-1 flex items-center gap-1.5 font-mono text-[12px] text-[#4D4D4D]">
                  <FileCode2 className="h-3 w-3 shrink-0" />
                  <span className="truncate">
                    {finding.evidence.filePath}
                    {finding.evidence.lineRange
                      ? `:${finding.evidence.lineRange}`
                      : ""}
                  </span>
                </div>
              )}
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
