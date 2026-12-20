import { Suspense } from "react";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { getDashboardSummary } from "@/lib/api/client";

async function DashboardContent({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard">["searchParams"];
}) {
  const params = await searchParams;
  const summary = await getDashboardSummary();

  const submittedRepo =
    typeof params.repo === "string" ? params.repo : undefined;
  const submittedUrl =
    typeof params.url === "string" ? params.url : undefined;

  return (
    <DashboardView
      summary={summary}
      submittedRepo={submittedRepo}
      submittedUrl={submittedUrl}
    />
  );
}

export default function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] text-[14px] text-[#4D4D4D]">
          Loading Vibelytics dashboard...
        </div>
      }
    >
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
