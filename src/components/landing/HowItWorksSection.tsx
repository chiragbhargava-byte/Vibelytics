export function HowItWorksSection() {
  return (
    <section id="diff-proof" className="border-b border-[#00000014] bg-[#FFFFFF]">
      <div className="mx-auto max-w-[1200px] px-5 py-16 lg:py-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left 4 columns */}
          <div className="lg:col-span-4">
            <h2 className="type-section-heading">
              No cryptic error codes. Just what broke and how to fix it.
            </h2>
          </div>

          {/* Right 7 columns */}
          <div className="space-y-5 lg:col-span-7 lg:col-start-6">
            <p className="type-body max-w-[65ch] text-[#4D4D4D]">
              Every finding names the exact file, line range, or HTTP header
              alongside what an attacker or user can actually do with it, plus
              a patch you can paste directly into your codebase.
            </p>

            <div className="vercel-card p-5">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#00000014] pb-2.5">
                <span className="text-[14px] font-medium text-[#171717]">
                  Example: missing Row Level Security policy
                </span>
                <span className="font-mono text-[12px] text-[#4D4D4D]">
                  supabase/migrations/20261104_invoices.sql:1-12
                </span>
              </div>

              <p className="mb-3 max-w-[65ch] text-[14px] text-[#4D4D4D]">
                RLS is enabled on{" "}
                <code className="font-mono text-[12px] text-[#171717]">
                  public.invoices
                </code>
                , but without a tenant policy any authenticated user can query
                another workspace&apos;s rows over PostgREST.
              </p>

              <pre className="overflow-x-auto rounded-[6px] bg-[#FAFAFA] p-3.5 font-mono text-[12px] leading-[1.67] text-[#171717] shadow-[0_0_0_1px_rgb(235,235,235)]">
                <code>{`CREATE POLICY "Users can manage own invoices"
ON public.invoices
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);`}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
