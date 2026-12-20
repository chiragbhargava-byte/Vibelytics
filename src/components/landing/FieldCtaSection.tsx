import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FieldCtaSection() {
  return (
    <section className="border-b border-[#00000014] bg-[#EBEBEB]">
      <div className="mx-auto max-w-[1200px] px-5 py-16 lg:py-20">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-12">
            <h2 className="type-section-heading max-w-none text-[#171717]">
              Run all five checks against your repository and live URL before
              you ship.
            </h2>
          </div>

          <div className="space-y-5 lg:col-span-8">
            <p className="type-body max-w-[65ch] text-[#4D4D4D]">
              Start in demo mode right now with sample telemetry, or connect a
              FastAPI backend via{" "}
              <code className="rounded-[4px] bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[12px] text-[#171717] shadow-[0_0_0_1px_rgba(0,0,0,0.08)]">
                NEXT_PUBLIC_API_BASE_URL
              </code>{" "}
              for live HTTP and repository metadata checks.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <a href="#audit-form">
                <Button size="lg">
                  Paste repo and URL
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </a>
              <Link href="/dashboard">
                <Button variant="outline" size="lg">
                  Open demo workspace
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
