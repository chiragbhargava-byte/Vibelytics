'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import type { AuditLogLine, AuditReport } from '@/lib/audit-types';
import { saveActiveReport } from '@/lib/audit-storage';
import SiteNavbar from '@/components/SiteNavbar';
import SiteFooter from '@/components/SiteFooter';

const CHECKLIST_STEPS = [
  {
    title: '01 // Frontend & Mobile Layout',
    description: 'Inspecting page markup, viewport metadata, and heading structure',
    scoreKey: 'frontend' as const,
  },
  {
    title: '02 // Backend & API Routes',
    description: 'Reviewing sampled public route files and HTTP response status',
    scoreKey: 'backend' as const,
  },
  {
    title: '03 // Database & Row-Level Security',
    description: 'Looking for public schema and migration files in the repository',
    scoreKey: 'database' as const,
  },
  {
    title: '04 // Security & Exposed Keys',
    description: 'Checking inspected HTML patterns and browser security headers',
    scoreKey: 'security' as const,
  },
  {
    title: '05 // SEO Ranking & Meta',
    description: 'Checking page metadata, robots.txt, and sitemap.xml',
    scoreKey: 'seo' as const,
  },
];

type StepStatus = 'queued' | 'active' | 'done';

const LOG_TONE_CLASS: Record<AuditLogLine['tone'], string> = {
  outline: 'text-outline',
  primary: 'text-primary',
  warning: 'text-warning',
  error: 'text-error',
  surface: 'text-on-surface',
};

function cleanDisplayHost(url: string): string {
  if (!url) return 'No live URL';
  return url.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

function cleanDisplayRepo(url: string): string {
  if (!url) return 'No repository linked';
  return url.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

export default function LiveScanWindow() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const queryLiveUrl = searchParams.get('url') ?? '';
  const queryRepoUrl = searchParams.get('repo') ?? '';

  const [displayLive, setDisplayLive] = useState(
    cleanDisplayHost(queryLiveUrl)
  );
  const [displayRepo, setDisplayRepo] = useState(
    cleanDisplayRepo(queryRepoUrl)
  );

  const [percent, setPercent] = useState(12);
  const [elapsedSeconds, setElapsedSeconds] = useState('01.2s');
  const [stepStates, setStepStates] = useState<StepStatus[]>([
    'active',
    'queued',
    'queued',
    'queued',
    'queued',
  ]);
  const [stepScores, setStepScores] = useState<(number | null)[]>([null, null, null, null, null]);
  const [visibleLogs, setVisibleLogs] = useState<AuditLogLine[]>([
    {
      tone: 'outline',
      text: `> Connecting to ${queryLiveUrl ? cleanDisplayHost(queryLiveUrl) : 'shop-vibe.vercel.app'}...`,
    },
  ]);
  const [scanComplete, setScanComplete] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [runNonce, setRunNonce] = useState(0);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const scheduleReveal = (report: AuditReport) => {
      clearTimers();
      const finalScores = [
        report.scores.frontend,
        report.scores.backend,
        report.scores.database,
        report.scores.security,
        report.scores.seo,
      ];

      const initTimer = setTimeout(() => {
        if (cancelled) return;
        setDisplayLive(report.displayLiveHost);
        setDisplayRepo(report.displayRepoSlug);
        setStepStates(['active', 'queued', 'queued', 'queued', 'queued']);
        setStepScores([null, null, null, null, null]);
        setPercent(12);
        setElapsedSeconds('01.2s');
        setScanComplete(false);
        setScanError(null);
        setVisibleLogs(report.logs.length > 0 ? [report.logs[0]] : []);
      }, 0);
      timersRef.current.push(initTimer);

      const stages = [
        { delay: 550, pct: 28, time: '02.8s', doneIdx: 0, activeIdx: 1, logIdx: 1 },
        { delay: 1100, pct: 52, time: '05.4s', doneIdx: 1, activeIdx: 2, logIdx: 2 },
        { delay: 1700, pct: 74, time: '08.1s', doneIdx: 2, activeIdx: 3, logIdx: 3 },
        { delay: 2250, pct: 91, time: '10.2s', doneIdx: 3, activeIdx: 4, logIdx: 4 },
        {
          delay: 2800,
          pct: 100,
          time: `${report.durationSeconds.toFixed(1)}s`,
          doneIdx: 4,
          activeIdx: -1,
          logIdx: 5,
        },
      ];

      stages.forEach((stage) => {
        const timer = setTimeout(() => {
          if (cancelled) return;
          setPercent(stage.pct);
          setElapsedSeconds(stage.time);
          setStepStates((prev) => {
            const next = [...prev];
            next[stage.doneIdx] = 'done';
            if (stage.activeIdx >= 0) next[stage.activeIdx] = 'active';
            return next;
          });
          setStepScores((prev) => {
            const next = [...prev];
            next[stage.doneIdx] = finalScores[stage.doneIdx];
            return next;
          });
          const logLine = report.logs[stage.logIdx];
          if (logLine) {
            setVisibleLogs((prev) => [...prev, logLine]);
          }
          if (stage.pct === 100) {
            setScanComplete(true);
          }
        }, stage.delay);
        timersRef.current.push(timer);
      });
    };

    const run = async () => {
      if (!queryLiveUrl || !queryRepoUrl) {
        setScanError('Please go back and fill in both the Live Website URL and GitHub Repository fields.');
        setPercent(0);
        setStepStates(['queued', 'queued', 'queued', 'queued', 'queued']);
        return;
      }

      const preTimer0 = setTimeout(() => {
        if (cancelled) return;
        setScanError(null);
        setScanComplete(false);
        setStepStates(['active', 'queued', 'queued', 'queued', 'queued']);
        setStepScores([null, null, null, null, null]);
        setPercent(14);
        setElapsedSeconds('00.8s');
        setVisibleLogs([
          {
            tone: 'outline',
            text: `> Connecting to ${
              queryLiveUrl ? cleanDisplayHost(queryLiveUrl) : cleanDisplayRepo(queryRepoUrl)
            }...`,
          },
        ]);
      }, 0);

      const preTimer1 = setTimeout(() => {
        if (cancelled) return;
        setPercent((p) => (p < 36 ? 36 : p));
        setElapsedSeconds('02.4s');
        setVisibleLogs((prev) => [
          ...prev,
          { tone: 'surface', text: '> Fetching live HTML, response headers, and source tree...' },
        ]);
      }, 900);

      const preTimer2 = setTimeout(() => {
        if (cancelled) return;
        setPercent((p) => (p < 58 ? 58 : p));
        setElapsedSeconds('04.9s');
        setStepStates(['done', 'active', 'queued', 'queued', 'queued']);
        setVisibleLogs((prev) => [
          ...prev,
            { tone: 'primary', text: '> Google Gemma is analyzing the collected evidence...' },
        ]);
      }, 2200);

      timersRef.current.push(preTimer0, preTimer1, preTimer2);

      try {
        const res = await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            liveUrl: queryLiveUrl,
            repoUrl: queryRepoUrl,
          }),
          signal: controller.signal,
        });

        const data = (await res.json()) as { report?: AuditReport; error?: string };
        if (cancelled) return;
        clearTimers();

        if (!res.ok || !data.report) {
          setScanError(data.error || 'Could not complete the audit for this target.');
          setPercent(0);
          return;
        }

        saveActiveReport(data.report);
        scheduleReveal(data.report);
      } catch (err) {
        if ((err as Error).name === 'AbortError' || cancelled) return;
        clearTimers();
        setScanError(err instanceof Error ? err.message : 'Network error while running audit.');
      }
    };

    run();

    return () => {
      cancelled = true;
      clearTimers();
      controller.abort();
    };
  }, [queryLiveUrl, queryRepoUrl, runNonce, clearTimers]);

  function handleReplayScan() {
    setRunNonce((n) => n + 1);
  }

  function handleRunSampleFallback() {
    router.replace('/scan?url=https://shop-vibe.vercel.app&repo=https://github.com/alex-dev/shop-vibe');
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SiteNavbar actionLabel="Cancel scan" />

      {/* Centered Scanning Window */}
      <main className="flex-1 flex items-center justify-center py-12 px-gutter-lg md:px-page-margin">
        <div className="w-full max-w-3xl flex flex-col gap-gutter-lg">
          {/* Title Block */}
          <div className="flex flex-col gap-gutter-xs text-center items-center">
            <span className="font-label text-label-md text-primary uppercase tracking-widest">
              {scanError
                ? 'Sandbox Audit // Attention Needed'
                : scanComplete
                  ? 'Sandbox Audit // Complete'
                  : 'Sandbox Audit // Running'}
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
              {scanError
                ? 'Could not finish scanning target'
                : scanComplete
                  ? 'Audit complete and ready to review'
                  : 'Testing your app end-to-end'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant max-w-xl text-pretty">
              Checking live pages and source code for hidden bugs, exposed keys, and SEO gaps.
            </p>
          </div>

          {/* Architectural Scan Window */}
          <section className="rounded-lg bg-surface-container-low border border-outline-variant overflow-hidden">
            {/* Window Top Bar */}
            <div className="px-gutter-lg py-gutter-md border-b border-outline-variant bg-surface-container-lowest flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-md">
                <span className="font-label text-label-md text-on-surface">{displayLive}</span>
                <span className="font-label text-label-sm text-outline">+</span>
                <span className="font-label text-label-md text-on-surface-variant">{displayRepo}</span>
              </div>
              <div className="flex items-center gap-gutter-md">
                <span className="font-label text-label-md text-outline tabular-nums">
                  {elapsedSeconds}
                </span>
                <span className="font-label text-label-lg text-primary tabular-nums">{percent}%</span>
              </div>
            </div>

            {/* Progress Track */}
            <div className="w-full h-1.5 bg-surface-container-lowest relative overflow-hidden">
              <div
                className="h-full bg-primary-container transition-all duration-500 ease-out relative overflow-hidden"
                style={{ width: `${percent}%` }}
              >
                {!scanComplete && !scanError && (
                  <div className="sweep-highlight absolute inset-y-0 w-1/3 bg-primary/60" />
                )}
              </div>
            </div>

            {scanError ? (
              <div className="p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
                <div className="p-gutter-lg rounded bg-error-container/30 border border-error/40 flex flex-col gap-gutter-sm">
                  <span className="font-label text-label-md text-error uppercase">Scan Halted</span>
                  <p className="font-body text-body-md text-on-surface">{scanError}</p>
                </div>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <Link
                    href="/#scanner"
                    className="inline-flex items-center justify-center px-gutter-md py-2.5 rounded bg-surface-container border border-outline-variant text-on-surface font-label uppercase hover:border-primary hover:text-primary transition-colors duration-150"
                  >
                    <span className="font-label text-label-md">Edit Target URL</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleRunSampleFallback}
                    className="inline-flex items-center justify-center px-gutter-md py-2.5 rounded bg-primary-container text-on-primary-container font-label uppercase hover:bg-primary transition-colors duration-150 cursor-pointer"
                  >
                    <span className="font-label text-label-md">Run Sample: shop-vibe</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* 5-Pillar Live Checklist */}
                <div className="p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-sm">
                  {CHECKLIST_STEPS.map((step, index) => {
                    const state = stepStates[index];
                    const score = stepScores[index];
                    const rowClass =
                      state === 'active'
                        ? 'bg-surface-container border-primary'
                        : state === 'done'
                          ? 'bg-surface-container border-outline-variant'
                          : 'bg-surface-container-lowest border-outline-variant opacity-75';
                    const titleClass =
                      state === 'active'
                        ? 'text-primary'
                        : state === 'done'
                          ? 'text-on-surface'
                          : 'text-on-surface-variant';
                    const badgeClass = state === 'queued' ? 'text-outline' : 'text-primary';

                    return (
                      <div
                        key={step.title}
                        className={`flex items-center justify-between gap-gutter-md p-gutter-md rounded border transition-colors duration-150 ${rowClass}`}
                      >
                        <div className="flex flex-col gap-gutter-xs">
                          <span className={`font-headline text-title-md ${titleClass}`}>
                            {step.title}
                          </span>
                          <span
                            className={`font-body text-body-sm ${
                              state === 'queued' ? 'text-outline' : 'text-on-surface-variant'
                            }`}
                          >
                            {step.description}
                          </span>
                        </div>
                        <span
                          className={`font-label text-label-md uppercase shrink-0 tabular-nums ${badgeClass}`}
                        >
                          {state === 'queued'
                            ? 'Queued'
                            : state === 'active'
                              ? 'Scanning...'
                              : score !== null
                                ? `Done · ${score}`
                                : 'Done'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Live Telemetry Log */}
                <div className="px-gutter-lg md:px-gutter-xl pb-gutter-lg">
                  <div className="p-gutter-md rounded bg-surface-container-lowest border border-outline-variant font-label text-body-sm text-on-surface-variant flex flex-col gap-gutter-xs">
                    {visibleLogs.map((line, i) => (
                      <div key={i} className={LOG_TONE_CLASS[line.tone]}>
                        {line.text}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Window Footer Actions */}
            <div className="px-gutter-lg md:px-gutter-xl py-gutter-md border-t border-outline-variant bg-surface-container-lowest flex flex-wrap items-center justify-between gap-gutter-md">
              <button
                type="button"
                onClick={handleReplayScan}
                className="inline-flex items-center justify-center px-gutter-md py-2.5 rounded bg-surface-container border border-outline-variant text-on-surface font-label uppercase transition-colors duration-150 hover:border-primary hover:text-primary whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="font-label text-label-md">Replay Scan</span>
              </button>

              <Link
                href="/results"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-primary-container text-on-primary-container font-label uppercase tracking-wider transition-colors duration-150 hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap shrink-0"
              >
                <span className="font-label text-label-md">View Full Report</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
