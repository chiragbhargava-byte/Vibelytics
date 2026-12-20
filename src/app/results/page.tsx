import { Suspense } from "react";
import { ResultsView } from "@/components/results/ResultsView";
import { DEMO_FINDINGS } from "@/data/demo/dashboard";
import { getScanDetail, isBackendConfigured } from "@/lib/api/client";

async function ResultsContent({
  searchParams,
}: {
  searchParams: PageProps<"/results">["searchParams"];
}) {
  const params = await searchParams;
  const scanId = typeof params.scanId === "string" ? params.scanId : undefined;
  const repoUrl = typeof params.repo === "string" ? params.repo : undefined;
  const websiteUrl = typeof params.url === "string" ? params.url : undefined;

  if (scanId && isBackendConfigured()) {
    const detail = await getScanDetail(scanId);
    return (
      <ResultsView
        findings={detail.findings}
        source={detail.source}
        scanId={scanId}
        repoUrl={detail.scan?.repoUrl ?? repoUrl}
        websiteUrl={detail.scan?.websiteUrl ?? websiteUrl}
      />
    );
  }

  return (
    <ResultsView
      findings={DEMO_FINDINGS}
      source="demo"
      scanId={scanId}
      repoUrl={repoUrl}
      websiteUrl={websiteUrl}
    />
  );
}

export default function ResultsPage({ searchParams }: PageProps<"/results">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] text-[14px] text-[#4D4D4D]">
          Loading demo analysis report...
        </div>
      }
    >
      <ResultsContent searchParams={searchParams} />
    </Suspense>
  );
}
