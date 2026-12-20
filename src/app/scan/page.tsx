import { Suspense } from "react";
import { ScanProgressView } from "@/components/scan/ScanProgressView";

async function ScanContent({
  searchParams,
}: {
  searchParams: PageProps<"/scan">["searchParams"];
}) {
  const params = await searchParams;
  const scanId = typeof params.scanId === "string" ? params.scanId : undefined;
  const repoUrl = typeof params.repo === "string" ? params.repo : undefined;
  const websiteUrl = typeof params.url === "string" ? params.url : undefined;

  return (
    <ScanProgressView
      scanId={scanId}
      repoUrl={repoUrl}
      websiteUrl={websiteUrl}
    />
  );
}

export default function ScanProgressPage({ searchParams }: PageProps<"/scan">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] text-[14px] text-[#4D4D4D]">
          Loading scan pipeline...
        </div>
      }
    >
      <ScanContent searchParams={searchParams} />
    </Suspense>
  );
}
