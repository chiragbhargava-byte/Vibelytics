"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { AuditInputForm } from "@/components/landing/AuditInputForm";

const FIX_AFTER_SNIPPET = `// src/app/api/admin/route.ts (server-only)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);`;

export function HeroSection() {
  const [copied, setCopied] = React.useState(false);

  async function handleCopyFix() {
    try {
      await navigator.clipboard.writeText(FIX_AFTER_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="border-b border-[#00000014] bg-[#FAFAFA]">
      <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-12 sm:pt-16 lg:pb-20">
        <div className="vibe-enter grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left 7 columns */}
          <div className="space-y-5 lg:col-span-7">
            <h1 className="type-headline">
              Paste a repo and live URL. Catch exposed service keys and missing
              RLS in one pass.
            </h1>

            <p className="type-lead max-w-[54ch] text-[#4D4D4D]">
              Checks Frontend, Backend, Database, Security &amp; SEO across your
              live site and source code.
            </p>

            <AuditInputForm
              targetRoute="/scan"
              title="Live audit target"
              submitLabel="Run demo audit"
            />
          </div>

          {/* Right 5 columns: Real Supabase key-leak diff */}
          <div className="lg:col-span-5 lg:pt-1">
            <div className="vercel-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#00000014] px-4 py-3">
                <span className="text-[14px] font-medium text-[#171717]">
                  Real fix: Supabase service key leak
                </span>
                <button
                  type="button"
                  onClick={handleCopyFix}
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-[6px] bg-[#FFFFFF] px-2.5 text-[13px] font-medium text-[#171717] shadow-[0_0_0_1px_rgb(235,235,235)] transition-colors duration-150 hover:bg-[#F2F2F2] cursor-pointer vibe-focus"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#15803d]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#4D4D4D]" />
                      Copy fix
                    </>
                  )}
                </button>
              </div>

              <div className="divide-y divide-[#00000014]">
                <div className="p-4">
                  <p className="mb-2 text-[14px] font-medium text-[#912018]">
                    Before — exposed in browser bundle
                  </p>
                  <pre className="overflow-x-auto rounded-[6px] border border-[#b42318]/20 bg-[#fef3f2] p-3 font-mono text-[12px] leading-[1.67] text-[#7a271a]">
                    <code>{`// src/components/AdminPanel.tsx:14
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE!
);`}</code>
                  </pre>
                </div>

                <div className="p-4">
                  <p className="mb-2 text-[14px] font-medium text-[#14532d]">
                    After — isolated on server route
                  </p>
                  <pre className="overflow-x-auto rounded-[6px] bg-[#FAFAFA] p-3 font-mono text-[12px] leading-[1.67] text-[#171717] shadow-[0_0_0_1px_rgb(235,235,235)]">
                    <code>{FIX_AFTER_SNIPPET}</code>
                  </pre>
                </div>

                <div className="space-y-2 p-4">
                  <p className="text-[14px] font-medium text-[#171717]">
                    What stopped breaking
                  </p>
                  <p className="text-[14px] leading-[1.43] text-[#4D4D4D]">
                    Visitors can no longer extract your service role key from
                    client JavaScript or bypass Row Level Security.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
