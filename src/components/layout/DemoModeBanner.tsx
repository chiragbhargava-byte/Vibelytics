import type { DataSourceMode } from "@/types/audit";

interface DemoModeBannerProps {
  source: DataSourceMode;
}

export function DemoModeBanner({ source }: DemoModeBannerProps) {
  if (source === "api") {
    return (
      <div className="flex items-center gap-2.5 rounded-[6px] bg-[#FFFFFF] px-3.5 py-2.5 text-[14px] text-[#171717] shadow-[0_0_0_1px_rgb(235,235,235)]">
        <span className="h-2 w-2 rounded-full bg-[#15803d]" />
        <span>Connected to FastAPI backend</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] bg-[#FFFFFF] px-3.5 py-2.5 text-[14px] text-[#4D4D4D] shadow-[0_0_0_1px_rgb(235,235,235)]">
      <div className="flex items-center gap-2.5">
        <span className="h-2 w-2 shrink-0 rounded-full bg-[#0068D6]" />
        <span>
          <strong className="font-medium text-[#171717]">Demo mode:</strong>{" "}
          Showing sample telemetry. Live scanning requires{" "}
          <code className="rounded-[4px] bg-[#EBEBEB] px-1.5 py-0.5 font-mono text-[12px] text-[#171717]">
            NEXT_PUBLIC_API_BASE_URL
          </code>
          .
        </span>
      </div>
    </div>
  );
}
