'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import heroLabAtmosphere from '@/src/assets/images/hero_lab_atmosphere_1797054016424.jpg';
import SiteNavbar from '@/components/SiteNavbar';
import SiteFooter from '@/components/SiteFooter';

const PILLARS = [
  {
    code: '01 // Frontend',
    tag: 'UI & Console',
    title: 'Viewport, headings & visible page structure',
    description:
      'Inspects the submitted page markup for viewport setup, heading structure, and signals that can make the interface hard to use.',
  },
  {
    code: '02 // Backend',
    tag: 'APIs & Routes',
    title: 'HTTP errors, route handlers & validation patterns',
    description:
      'Checks the live response and samples public API route files for error handling and input validation patterns.',
  },
  {
    code: '03 // Database',
    tag: 'Schemas & Rules',
    title: 'Schema files & database access patterns',
    description:
      'Reviews public schema and migration files for database access-control signals. No database credentials are needed.',
  },
  {
    code: '04 // Security',
    tag: 'Keys & Auth',
    title: 'Exposed key patterns & security headers',
    description:
      'Checks the inspected HTML and response headers for common exposed-key patterns and missing browser protections.',
  },
  {
    code: '05 // SEO Ranking',
    tag: 'Search & Meta',
    title: 'Titles, social previews & crawl files',
    description:
      'Checks page metadata, headings, robots.txt, and sitemap.xml to surface basic search-readiness gaps.',
  },
];

export default function LandingScanner() {
  const router = useRouter();
  const urlInputRef = useRef<HTMLInputElement>(null);
  const repoInputRef = useRef<HTMLInputElement>(null);

  const [liveUrl, setLiveUrl] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isLaunching, setIsLaunching] = useState(false);
  const [previewTab, setPreviewTab] = useState<'plain' | 'code'>('plain');

  function fillSampleTarget() {
    setFormError(null);
    setLiveUrl('https://shop-vibe.vercel.app');
    setRepoUrl('https://github.com/alex-dev/shop-vibe');
  }

  function handleRunAudit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedLive = liveUrl.trim();
    const trimmedRepo = repoUrl.trim();

    if (!trimmedLive || !trimmedRepo) {
      setFormError(
        !trimmedLive && !trimmedRepo
          ? 'Please fill in both the Live Website URL and GitHub Repository fields.'
          : !trimmedLive
            ? 'Please fill in the Live Website URL field.'
            : 'Please fill in the GitHub Repository field.'
      );
      if (!trimmedLive) urlInputRef.current?.focus();
      else repoInputRef.current?.focus();
      return;
    }

    setFormError(null);
    setIsLaunching(true);

    const params = new URLSearchParams();
    if (trimmedLive) params.set('url', trimmedLive);
    if (trimmedRepo) params.set('repo', trimmedRepo);

    setTimeout(() => {
      router.push(`/scan?${params.toString()}`);
    }, 550);
  }

  function scrollToScanner() {
    const el = document.getElementById('scanner');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => {
      urlInputRef.current?.focus();
    }, 350);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SiteNavbar />

      <main id="top" className="flex-1">
        {/* Atmospheric Hero + Interactive URL / GitHub Scanner */}
        <section id="scanner" className="relative overflow-hidden border-b border-outline-variant">
          <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#09100C] via-[#0E1511] to-[#161D19]">
            <Image
              src={heroLabAtmosphere}
              alt="Dark atmospheric research lab lighting"
              fill
              priority
              referrerPolicy="no-referrer"
              className="object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-surface/40 via-surface/75 to-surface" />
          </div>

          <div className="relative z-10 max-w-6xl mx-auto px-gutter-lg md:px-page-margin pt-20 pb-24 md:pt-28 md:pb-32">
            <div className="max-w-3xl mx-auto text-center flex flex-col items-center gap-gutter-lg">
              <span className="animate-enter font-label text-label-md text-primary uppercase tracking-widest">
                Full-Stack Audit for AI-Built Apps
              </span>

              <h1 className="animate-enter font-headline text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
                Your vibe-coded app. Tested before it breaks.
              </h1>

              <p className="animate-enter-delay-1 font-body text-body-lg text-on-surface-variant max-w-2xl text-pretty">
                AI builds fast, but hides subtle mistakes. Paste your live link or GitHub repo to test
                Frontend, Backend, Database, Security, and SEO. Google Gemma turns the scan evidence
                into plain-English findings and fixes.
              </p>
            </div>

            {/* Interactive Scanner Console */}
            <div className="mt-12 max-w-3xl mx-auto">
              <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-lg md:p-gutter-xl transition-colors duration-150 hover:border-outline">
                <div className="flex flex-col gap-gutter-lg">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-sm">
                    <span className="font-label text-label-md text-primary uppercase tracking-wider">
                      Target Application // URL + Repo
                    </span>

                    <button
                      type="button"
                      onClick={fillSampleTarget}
                      className="font-label text-label-md text-outline hover:text-primary transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded cursor-pointer"
                    >
                      Fill sample: shop-vibe
                    </button>
                  </div>

                  <form onSubmit={handleRunAudit} className="flex flex-col gap-gutter-md" noValidate>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                      <label className="flex flex-col gap-gutter-xs w-full">
                        <span className="font-label text-label-md text-on-surface-variant uppercase">
                          Live Website URL
                        </span>
                        <input
                          ref={urlInputRef}
                          id="scan-url-input"
                          type="url"
                          required
                          aria-invalid={Boolean(formError && !liveUrl.trim())}
                          aria-describedby={formError ? 'scan-form-error' : undefined}
                          value={liveUrl}
                          onChange={(e) => {
                            setLiveUrl(e.target.value);
                            if (formError) setFormError(null);
                          }}
                          placeholder="https://my-vibe-app.vercel.app"
                          className="w-full px-gutter-md py-3.5 rounded bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-label text-body-md transition-colors duration-150 focus:border-primary focus:ring-0 focus:outline-none"
                        />
                      </label>

                      <label className="flex flex-col gap-gutter-xs w-full">
                        <span className="font-label text-label-md text-on-surface-variant uppercase">
                          GitHub Repository
                        </span>
                        <input
                          ref={repoInputRef}
                          id="scan-repo-input"
                          type="url"
                          required
                          aria-invalid={Boolean(formError && !repoUrl.trim())}
                          aria-describedby={formError ? 'scan-form-error' : undefined}
                          value={repoUrl}
                          onChange={(e) => {
                            setRepoUrl(e.target.value);
                            if (formError) setFormError(null);
                          }}
                          placeholder="https://github.com/username/vibe-app"
                          className="w-full px-gutter-md py-3.5 rounded bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-label text-body-md transition-colors duration-150 focus:border-primary focus:ring-0 focus:outline-none"
                        />
                      </label>
                    </div>

                    {formError && (
                      <div
                        id="scan-form-error"
                        role="alert"
                        className="px-gutter-md py-2.5 rounded bg-error-container/40 border border-error/40 font-body text-body-sm text-error"
                      >
                        {formError}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pt-gutter-xs">
                      <span className="font-body text-body-sm text-outline">
                        Checks Frontend, Backend, Database, Security &amp; SEO across your live site and source code.
                      </span>
                      <motion.button
                        type="submit"
                        disabled={isLaunching}
                        whileTap={{ scale: 0.97 }}
                        className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded bg-primary-container text-on-primary-container font-label uppercase tracking-wider transition-colors duration-150 hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-80"
                      >
                        <span className="font-label text-label-lg">
                          {isLaunching ? 'Launching...' : 'Run Free Audit'}
                        </span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </motion.button>
                    </div>
                  </form>
                </div>

                {/* Live Interactive Scan Output (revealed on submit) */}
                {isLaunching && (
                  <div className="mt-gutter-lg pt-gutter-lg border-t border-outline-variant">
                    <div className="flex items-center justify-between gap-gutter-md mb-gutter-sm">
                      <span className="font-label text-label-md text-primary uppercase">
                        Opening live sandbox scanner...
                      </span>
                      <span className="font-label text-label-md text-on-surface tabular-nums">
                        35%
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-surface-container-lowest overflow-hidden">
                      <div
                        className="h-full bg-primary-container transition-all duration-500 ease-out"
                        style={{ width: '35%' }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 4-Column Telemetry Strip */}
        <section className="border-b border-outline-variant bg-surface-container-lowest">
          <div className="max-w-6xl mx-auto px-gutter-lg md:px-page-margin py-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs p-gutter-md border-l border-outline-variant">
                <span className="font-label text-label-md text-outline uppercase">FIG. 01 // FRONTEND</span>
                <span className="font-headline text-headline-lg text-primary tabular-nums">98%</span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Dead buttons &amp; layout breaks caught before launch
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs p-gutter-md border-l border-outline-variant">
                <span className="font-label text-label-md text-outline uppercase">FIG. 02 // SECURITY</span>
                <span className="font-headline text-headline-lg text-on-surface tabular-nums">14</span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Common AI-generated key &amp; auth leaks checked
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs p-gutter-md border-l border-outline-variant">
                <span className="font-label text-label-md text-outline uppercase">FIG. 03 // CLARITY</span>
                <span className="font-headline text-headline-lg text-on-surface tabular-nums">0</span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Confusing DevOps jargon in your final report
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs p-gutter-md border-l border-outline-variant">
                <span className="font-label text-label-md text-outline uppercase">FIG. 04 // SEO &amp; SPEED</span>
                <span className="font-headline text-headline-lg text-primary tabular-nums">&lt; 12s</span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  From pasting your link to actionable fixes
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 5-Pillar Audit Showcase */}
        <section id="checks" className="py-20 md:py-28 border-b border-outline-variant">
          <div className="max-w-6xl mx-auto px-gutter-lg md:px-page-margin">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
              <div className="lg:col-span-5 lg:sticky lg:top-24 flex flex-col gap-gutter-md">
                <span className="font-label text-label-md text-primary uppercase">Full-Stack Coverage</span>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
                  Five critical checks. Explained like a human.
                </h2>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  AI coding tools write code that looks right on the surface, but often leave hidden cracks
                  underneath. Hover any layer to see what Vibelytics catches.
                </p>
              </div>

              <div className="lg:col-span-7 flex flex-col gap-gutter-md">
                {PILLARS.map((pillar) => (
                  <article
                    key={pillar.code}
                    className="group p-gutter-lg rounded-md bg-surface-container-low border border-outline-variant transition-all duration-150 ease-out hover:border-primary hover:bg-surface-container"
                  >
                    <header className="flex items-center justify-between gap-gutter-sm mb-gutter-sm">
                      <span className="font-label text-label-md text-primary uppercase">{pillar.code}</span>
                      <span className="font-label text-label-md text-outline uppercase">{pillar.tag}</span>
                    </header>
                    <h3 className="font-headline text-title-lg text-on-surface mb-gutter-xs group-hover:text-primary transition-colors duration-150">
                      {pillar.title}
                    </h3>
                    <p className="font-body text-body-md text-on-surface-variant">{pillar.description}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Terminal / Beginner-Friendly Fix Preview */}
        <section id="preview" className="py-20 md:py-28 border-b border-outline-variant bg-surface-container-lowest">
          <div className="max-w-6xl mx-auto px-gutter-lg md:px-page-margin">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
              <div className="lg:col-span-5 flex flex-col gap-gutter-md">
                <span className="font-label text-label-md text-primary uppercase">Beginner-First Output</span>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
                  No cryptic error codes. Just what broke and how to fix it.
                </h2>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  Every issue comes with a plain-English explanation and a copy-paste prompt or code snippet
                  you can drop straight back into your AI editor.
                </p>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-lg bg-surface-container-low border border-outline-variant overflow-hidden">
                  <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
                    <div role="tablist" aria-label="Report preview mode" className="inline-flex gap-gutter-lg">
                      <button
                        role="tab"
                        id="tab-plain"
                        aria-selected={previewTab === 'plain'}
                        aria-controls="panel-plain"
                        type="button"
                        onClick={() => setPreviewTab('plain')}
                        className={`pb-gutter-xs border-b-2 font-label uppercase transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                          previewTab === 'plain'
                            ? 'border-primary text-primary'
                            : 'border-transparent text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        <span className="font-label text-label-lg">Plain-English Fix</span>
                      </button>
                      <button
                        role="tab"
                        id="tab-code"
                        aria-selected={previewTab === 'code'}
                        aria-controls="panel-code"
                        type="button"
                        onClick={() => setPreviewTab('code')}
                        className={`pb-gutter-xs border-b-2 font-label uppercase transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                          previewTab === 'code'
                            ? 'border-primary text-primary'
                            : 'border-transparent text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        <span className="font-label text-label-lg">Code Diff</span>
                      </button>
                    </div>
                    <span className="font-label text-label-md text-error uppercase">Critical // Security</span>
                  </div>

                  {previewTab === 'plain' ? (
                    <div
                      id="panel-plain"
                      role="tabpanel"
                      aria-labelledby="tab-plain"
                      className="p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md"
                    >
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-outline uppercase">What We Found</span>
                        <p className="font-headline text-title-lg text-on-surface">
                          Your Supabase service key is exposed in frontend code.
                        </p>
                      </div>
                      <p className="font-body text-body-md text-on-surface-variant text-pretty">
                        Because this key sits inside <span className="font-label text-on-surface">src/lib/db.js</span>,
                        anyone visiting your website can inspect it and delete or read your entire database.
                      </p>
                      <div className="p-gutter-md rounded bg-surface-container-lowest border border-outline-variant">
                        <span className="block font-label text-label-sm text-primary uppercase mb-gutter-xs">
                          How To Fix It
                        </span>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          Move the key to your server <span className="font-label text-on-surface">.env</span> file and
                          use the public <span className="font-label text-on-surface">ANON_KEY</span> in browser code
                          instead.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div
                      id="panel-code"
                      role="tabpanel"
                      aria-labelledby="tab-code"
                      className="p-gutter-lg md:p-gutter-xl font-label text-body-sm"
                    >
                      <div className="p-gutter-md rounded bg-surface-container-lowest border border-outline-variant overflow-x-auto leading-relaxed">
                        <div className="text-outline">{'// src/lib/db.js'}</div>
                        <div className="text-error">- const key = process.env.NEXT_PUBLIC_SUPABASE_SERVICE_KEY;</div>
                        <div className="text-primary">+ const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;</div>
                        <div className="text-on-surface-variant mt-gutter-sm">
                          export const supabase = createClient(url, key);
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Signature Mint Final CTA Block */}
        <section className="py-24 md:py-32">
          <div className="max-w-6xl mx-auto px-gutter-lg md:px-page-margin">
            <div className="max-w-xl mx-auto p-gutter-xl md:p-12 rounded-md bg-primary-container text-on-primary-container flex flex-col items-start gap-gutter-lg transition-transform duration-150 hover:-translate-y-0.5">
              <h2 className="font-headline text-headline-lg text-on-primary-container">
                Ready to test your build?
              </h2>
              <p className="font-body text-body-md text-on-primary-container max-w-md text-pretty">
                Ship your vibe-coded project knowing your frontend, backend, database, security, and SEO are
                actually solid.
              </p>
              <button
                type="button"
                onClick={scrollToScanner}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-surface text-on-surface font-label uppercase tracking-wider transition-colors duration-150 hover:bg-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-surface whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="font-label text-label-lg">Scan Your App Now</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
    </MotionConfig>
  );
}
