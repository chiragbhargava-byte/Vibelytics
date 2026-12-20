"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  FileCode2,
  Globe,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getSeverityStyles } from "@/lib/utils";
import type { AuditFinding } from "@/types/audit";

interface FindingDetailPanelProps {
  finding: AuditFinding | null;
  onClose: () => void;
}

export function FindingDetailPanel({
  finding,
  onClose,
}: FindingDetailPanelProps) {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const copied = Boolean(finding && copiedId === finding.id);

  React.useEffect(() => {
    if (!finding) return;
    closeButtonRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finding, onClose]);

  async function handleCopyPatch(text: string, findingId: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(findingId);
      window.setTimeout(
        () => setCopiedId((prev) => (prev === findingId ? null : prev)),
        1800
      );
    } catch {
      setCopiedId(null);
    }
  }

  return (
    <AnimatePresence>
      {finding && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="finding-detail-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#171717]/30"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[#00000014] bg-[#FFFFFF] text-[#171717] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#00000014] p-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {(() => {
                    const sev = getSeverityStyles(finding.severity);
                    return (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 text-[12px] font-medium ${sev.badgeClass}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${sev.dotClass}`}
                        />
                        {sev.label}
                      </span>
                    );
                  })()}
                  <Badge variant="default" className="uppercase text-[11px]">
                    {finding.engine}
                  </Badge>
                  {finding.cwe && (
                    <span className="font-mono text-[12px] text-[#4D4D4D]">
                      {finding.cwe}
                    </span>
                  )}
                  <Badge variant="secondary" className="text-[11px]">
                    Demo Finding
                  </Badge>
                </div>
                <h2
                  id="finding-detail-title"
                  className="text-[18px] font-medium tracking-[-0.02em] text-[#171717]"
                >
                  {finding.title}
                </h2>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                aria-label="Close finding details"
                onClick={onClose}
                className="inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-[6px] bg-[#FFFFFF] text-[#4D4D4D] shadow-[0_0_0_1px_rgb(235,235,235)] transition-colors hover:bg-[#F2F2F2] hover:text-[#171717] cursor-pointer vibe-focus"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <div className="grid grid-cols-2 divide-x divide-[#00000014] rounded-[6px] bg-[#FAFAFA] shadow-[0_0_0_1px_rgb(235,235,235)]">
                <div className="p-3">
                  <span className="text-[12px] text-[#4D4D4D]">Confidence</span>
                  <p className="mt-0.5 font-mono text-[15px] font-medium text-[#171717] tabular-nums">
                    {finding.confidence ?? 90}%
                  </p>
                </div>

                <div className="p-3">
                  <span className="flex items-center gap-1 text-[12px] text-[#4D4D4D]">
                    <FileCode2 className="h-3 w-3" />
                    Location
                  </span>
                  <p className="mt-0.5 truncate font-mono text-[12px] text-[#171717]">
                    {finding.evidence.filePath
                      ? `${finding.evidence.filePath}${
                          finding.evidence.lineRange
                            ? `:${finding.evidence.lineRange}`
                            : ""
                        }`
                      : "Runtime HTTP observation"}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-[12px] font-medium text-[#4D4D4D]">
                  Summary
                </h3>
                <p className="text-[15px] leading-[1.5] text-[#171717]">
                  {finding.summary}
                </p>
              </div>

              <div className="rounded-[6px] bg-[#FAFAFA] p-3.5 shadow-[0_0_0_1px_rgb(235,235,235)] space-y-1">
                <h3 className="text-[12px] font-medium text-[#171717]">
                  Impact
                </h3>
                <p className="text-[14px] leading-[1.45] text-[#4D4D4D]">
                  {finding.impact}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-[12px] font-medium text-[#4D4D4D]">
                  Evidence
                </h3>

                {finding.evidence.url && (
                  <div className="flex items-center gap-2 rounded-[6px] bg-[#FAFAFA] px-3 py-2 font-mono text-[12px] text-[#171717] shadow-[0_0_0_1px_rgb(235,235,235)]">
                    <Globe className="h-3.5 w-3.5 shrink-0 text-[#4D4D4D]" />
                    {finding.evidence.requestMethod && (
                      <span className="rounded-[4px] bg-[#EBEBEB] px-1.5 py-0.5 text-[11px] font-medium text-[#171717]">
                        {finding.evidence.requestMethod}
                      </span>
                    )}
                    <span className="truncate">{finding.evidence.url}</span>
                  </div>
                )}

                {finding.evidence.snippet && (
                  <pre className="overflow-x-auto rounded-[6px] bg-[#FAFAFA] p-3.5 font-mono text-[12px] leading-[1.67] text-[#171717] shadow-[0_0_0_1px_rgb(235,235,235)]">
                    <code>{finding.evidence.snippet}</code>
                  </pre>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-[12px] font-medium text-[#0068D6]">
                  Remediation
                </h3>
                <p className="text-[15px] leading-[1.5] text-[#171717]">
                  {finding.suggestedFix}
                </p>

                {finding.fixPatch && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-[#4D4D4D]">
                        Suggested Patch
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleCopyPatch(finding.fixPatch!, finding.id)
                        }
                        className="min-h-[30px] px-2.5 text-[12px]"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3 w-3 text-[#15803d]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </Button>
                    </div>
                    <pre className="overflow-x-auto rounded-[6px] border border-[#15803d]/20 bg-[#ecfdf3] p-3.5 font-mono text-[12px] leading-[1.67] text-[#14532d]">
                      <code>{finding.fixPatch}</code>
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
