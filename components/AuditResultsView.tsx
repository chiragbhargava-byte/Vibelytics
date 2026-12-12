'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { AuditCategory, AuditIssue, IssueSeverity } from '@/lib/audit-types';
import SiteNavbar from '@/components/SiteNavbar';
import SiteFooter from '@/components/SiteFooter';
import {
  computeAdjustedScore,
  getActiveReportSnapshot,
  getServerReportSnapshot,
  subscribeActiveReport,
  updateIssueInActiveReport,
} from '@/lib/audit-storage';

type CategoryFilter = 'all' | AuditCategory;

function getSeverityTextClass(severity: IssueSeverity, status: AuditIssue['status']): string {
  if (status === 'fixed') return 'text-primary';
  if (status === 'ignored') return 'text-outline';
  if (severity === 'Critical') return 'text-error';
  if (severity === 'Warning') return 'text-warning';
  return 'text-primary';
}

function getScoreTextClass(score: number): string {
  if (score >= 80) return 'text-primary';
  if (score >= 60) return 'text-warning';
  return 'text-error';
}

export default function AuditResultsView() {
  const report = useSyncExternalStore(
    subscribeActiveReport,
    getActiveReportSnapshot,
    getServerReportSnapshot
  );

  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(() => report.issues[0]?.id ?? '0');
  const [activeFixTab, setActiveFixTab] = useState<'prompt' | 'diff'>('prompt');
  const [copiedFix, setCopiedFix] = useState(false);
  const [exportedSummary, setExportedSummary] = useState(false);

  const filteredIssues = useMemo(() => {
    if (activeCategory === 'all') return report.issues;
    return report.issues.filter((i) => i.category === activeCategory);
  }, [report.issues, activeCategory]);

  const selectedIssue = useMemo(() => {
    return (
      filteredIssues.find((i) => i.id === selectedId) ??
      filteredIssues[0] ??
      report.issues[0] ??
      null
    );
  }, [filteredIssues, selectedId, report.issues]);

  const { overallScore, fixedCount, totalCount } = useMemo(
    () => computeAdjustedScore(report),
    [report]
  );

  function handleSelectCategory(cat: CategoryFilter) {
    setActiveCategory(cat);
    const firstMatch =
      cat === 'all' ? report.issues[0] : report.issues.find((i) => i.category === cat);
    if (firstMatch) {
      setSelectedId(firstMatch.id);
    }
  }

  function handleToggleFixed() {
    if (!selectedIssue) return;
    const nextStatus = selectedIssue.status === 'fixed' ? 'open' : 'fixed';
    updateIssueInActiveReport(selectedIssue.id, { status: nextStatus });
  }

  function handleCopyCurrentFix() {
    if (!selectedIssue) return;
    const text =
      activeFixTab === 'prompt'
        ? selectedIssue.prompt
        : `${selectedIssue.diffBefore}\n${selectedIssue.diffAfter}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedFix(true);
    setTimeout(() => setCopiedFix(false), 1400);
  }

  function handleExportReportSummary() {
    const summaryLines = report.issues
      .map(
        (i) =>
          `[${i.status === 'fixed' ? 'Fixed' : i.severity}] ${i.label} (${i.file}): ${i.title}\n  Fix: ${i.remediation}`
      )
      .join('\n\n');
    const text = `Vibelytics Audit Report — ${report.displayLiveHost}\nOverall Score: ${overallScore}/100 (${fixedCount} of ${totalCount} fixed)\n\n${summaryLines}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setExportedSummary(true);
    setTimeout(() => setExportedSummary(false), 1600);
  }

  const categoryCards: {
    key: CategoryFilter;
    label: string;
    value: string;
    valueClass: string;
  }[] = [
    {
      key: 'all',
      label: 'All Checks',
      value: `${totalCount} Issues`,
      valueClass: 'text-on-surface',
    },
    {
      key: 'frontend',
      label: 'Frontend',
      value: `${report.scores.frontend}/100`,
      valueClass: getScoreTextClass(report.scores.frontend),
    },
    {
      key: 'backend',
      label: 'Backend',
      value: `${report.scores.backend}/100`,
      valueClass: getScoreTextClass(report.scores.backend),
    },
    {
      key: 'database',
      label: 'Database',
      value: `${report.scores.database}/100`,
      valueClass: getScoreTextClass(report.scores.database),
    },
    {
      key: 'security',
      label: 'Security',
      value: `${report.scores.security}/100`,
      valueClass: getScoreTextClass(report.scores.security),
    },
    {
      key: 'seo',
      label: 'SEO Rank',
      value: `${report.scores.seo}/100`,
      valueClass: getScoreTextClass(report.scores.seo),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SiteNavbar
        actionLabel="New scan"
        utilityAction={
          <button
            type="button"
            onClick={handleExportReportSummary}
            className="inline-flex min-h-10 items-center justify-center rounded-md border border-outline-variant bg-surface-container-low px-3 font-label text-label-md uppercase text-on-surface transition-colors hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap"
          >
            {exportedSummary ? 'Copied summary' : 'Export report'}
          </button>
        }
      />

      <main className="flex-1 py-10 md:py-14">
        <div className="max-w-6xl mx-auto px-gutter-lg md:px-page-margin flex flex-col gap-gutter-xl">
          {/* Overall Summary Header */}
          <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg pb-gutter-lg border-b border-outline-variant">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-primary uppercase">
                Audit Report // Full Stack
              </span>
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
                {report.headline}
              </h1>
              <p className="font-body text-body-md text-on-surface-variant max-w-2xl text-pretty">
                {report.description}
              </p>
            </div>

            <div className="flex items-baseline gap-gutter-md shrink-0 p-gutter-lg rounded-md bg-surface-container-low border border-outline-variant">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-outline uppercase">Overall Score</span>
                <span className="font-headline text-headline-lg text-primary tabular-nums">
                  {overallScore}/100
                </span>
              </div>
              <div className="flex flex-col border-l border-outline-variant pl-gutter-md">
                <span className="font-label text-label-sm text-outline uppercase">Fixed</span>
                <span className="font-headline text-title-lg text-on-surface tabular-nums">
                  {fixedCount} of {totalCount}
                </span>
              </div>
            </div>
          </section>

          {/* 5-Pillar Category Filter Strip */}
          <section
            aria-label="Filter by audit category"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-sm"
          >
            {categoryCards.map((card) => {
              const isCurrent = activeCategory === card.key;
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => handleSelectCategory(card.key)}
                  className={`text-left p-gutter-md rounded-md border transition-colors duration-150 cursor-pointer ${
                    isCurrent
                      ? 'bg-surface-container border-primary'
                      : 'bg-surface-container-low border-outline-variant hover:border-primary'
                  }`}
                >
                  <span
                    className={`block font-label text-label-sm uppercase ${
                      isCurrent ? 'text-primary' : 'text-outline'
                    }`}
                  >
                    {card.label}
                  </span>
                  <span
                    className={`block font-headline text-title-lg tabular-nums mt-1 ${card.valueClass}`}
                  >
                    {card.value}
                  </span>
                </button>
              );
            })}
          </section>

          {/* 2-Column Split: Issue List + Plain-English AI Fix */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            {/* Left Column: Issues List */}
            <div className="lg:col-span-5 flex flex-col gap-gutter-sm">
              {filteredIssues.length === 0 ? (
                <div className="p-gutter-lg rounded-md bg-surface-container-low border border-outline-variant flex flex-col items-start gap-gutter-md">
                  <span className="font-label text-label-md text-primary uppercase">
                    No issues in this category
                  </span>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    All automated checks in this category passed without warnings.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSelectCategory('all')}
                    className="px-gutter-md py-2 rounded bg-surface-container border border-outline-variant font-label text-label-md text-on-surface uppercase hover:border-primary hover:text-primary transition-colors duration-150 cursor-pointer"
                  >
                    Show All Checks
                  </button>
                </div>
              ) : (
                filteredIssues.map((issue) => {
                  const isSelected = selectedIssue?.id === issue.id;
                  const statusLabel =
                    issue.status === 'fixed'
                      ? 'Fixed'
                      : issue.status === 'ignored'
                        ? 'Ignored'
                        : issue.severity;
                  const statusColor = getSeverityTextClass(issue.severity, issue.status);

                  return (
                    <button
                      key={issue.id}
                      type="button"
                      onClick={() => setSelectedId(issue.id)}
                      className={`w-full text-left p-gutter-lg rounded-md border transition-all duration-150 cursor-pointer ${
                        isSelected
                          ? 'bg-surface-container border-primary'
                          : 'bg-surface-container-low border-outline-variant hover:border-outline hover:bg-surface-container'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-gutter-sm mb-gutter-xs">
                        <span className={`font-label text-label-sm uppercase ${statusColor}`}>
                          {statusLabel} {'//'} {issue.label}
                        </span>
                        <span className="font-label text-label-sm text-outline truncate max-w-[180px]">
                          {issue.file}
                        </span>
                      </div>
                      <div
                        className={`font-headline text-title-md text-on-surface ${
                          issue.status === 'fixed' ? 'line-through opacity-60' : ''
                        }`}
                      >
                        {issue.title}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Right Column: Detailed Explanation & AI Fix */}
            <div className="lg:col-span-7 lg:sticky lg:top-24">
              {selectedIssue ? (
                <article className="rounded-lg bg-surface-container-low border border-outline-variant overflow-hidden">
                  {/* Issue Header */}
                  <header className="p-gutter-lg md:p-gutter-xl border-b border-outline-variant flex flex-col gap-gutter-sm">
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                      <span
                        className={`font-label text-label-md uppercase ${getSeverityTextClass(
                          selectedIssue.severity,
                          selectedIssue.status
                        )}`}
                      >
                        {selectedIssue.status === 'fixed'
                          ? 'Fixed'
                          : selectedIssue.status === 'ignored'
                            ? 'Ignored'
                            : selectedIssue.severity}{' '}
                        {'//'} {selectedIssue.label}
                      </span>
                      <span className="font-label text-label-md text-outline">
                        {selectedIssue.file}
                      </span>
                    </div>
                    <h2 className="font-headline text-headline-md text-on-surface text-balance">
                      {selectedIssue.title}
                    </h2>
                  </header>

                  {/* Plain-English Breakdown */}
                  <div className="p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-outline uppercase">
                        What Went Wrong
                      </span>
                      <p className="font-body text-body-md text-on-surface text-pretty">
                        {selectedIssue.what}
                      </p>
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-outline uppercase">
                        Why It Matters
                      </span>
                      <p className="font-body text-body-md text-on-surface-variant text-pretty">
                        {selectedIssue.why}
                      </p>
                    </div>

                    {/* Fix Tabs: AI Fix Prompt vs Code Diff */}
                    <div className="flex flex-col gap-gutter-md pt-gutter-sm border-t border-outline-variant">
                      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                        <div
                          role="tablist"
                          aria-label="Fix format"
                          className="inline-flex gap-gutter-lg border-b border-outline-variant"
                        >
                          <button
                            role="tab"
                            id="tab-ai-prompt"
                            aria-selected={activeFixTab === 'prompt'}
                            aria-controls="panel-ai-prompt"
                            type="button"
                            onClick={() => setActiveFixTab('prompt')}
                            className={`pb-gutter-xs border-b-2 font-label uppercase transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                              activeFixTab === 'prompt'
                                ? 'border-primary text-primary'
                                : 'border-transparent text-on-surface-variant hover:text-on-surface'
                            }`}
                          >
                            <span className="font-label text-label-lg">AI Fix Prompt</span>
                          </button>
                          <button
                            role="tab"
                            id="tab-code-diff"
                            aria-selected={activeFixTab === 'diff'}
                            aria-controls="panel-code-diff"
                            type="button"
                            onClick={() => setActiveFixTab('diff')}
                            className={`pb-gutter-xs border-b-2 font-label uppercase transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                              activeFixTab === 'diff'
                                ? 'border-primary text-primary'
                                : 'border-transparent text-on-surface-variant hover:text-on-surface'
                            }`}
                          >
                            <span className="font-label text-label-lg">Code Diff</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handleCopyCurrentFix}
                          className="font-label text-label-md text-primary hover:text-on-surface uppercase transition-colors duration-150 cursor-pointer"
                        >
                          {copiedFix
                            ? 'Copied!'
                            : activeFixTab === 'prompt'
                              ? 'Copy Prompt'
                              : 'Copy Diff'}
                        </button>
                      </div>

                      {activeFixTab === 'prompt' ? (
                        <div
                          id="panel-ai-prompt"
                          role="tabpanel"
                          aria-labelledby="tab-ai-prompt"
                          className="p-gutter-md rounded bg-surface-container-lowest border border-outline-variant"
                        >
                          <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                            {selectedIssue.prompt}
                          </p>
                        </div>
                      ) : (
                        <div
                          id="panel-code-diff"
                          role="tabpanel"
                          aria-labelledby="tab-code-diff"
                          className="p-gutter-md rounded bg-surface-container-lowest border border-outline-variant font-label text-body-sm overflow-x-auto leading-relaxed"
                        >
                          <div className="text-error">{selectedIssue.diffBefore}</div>
                          <div className="text-primary">{selectedIssue.diffAfter}</div>
                        </div>
                      )}
                    </div>

                    {/* Action Footer */}
                    <div className="pt-gutter-md border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
                      <Link
                        href={`/issues/${encodeURIComponent(selectedIssue.id)}`}
                        className="inline-flex items-center gap-gutter-xs font-label text-label-md text-primary hover:text-on-surface uppercase transition-colors duration-150"
                      >
                        <span>Open Full Detail</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={handleToggleFixed}
                        className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded bg-primary-container text-on-primary-container font-label uppercase tracking-wider transition-colors duration-150 hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary shrink-0 whitespace-nowrap cursor-pointer"
                      >
                        <span className="font-label text-label-md">
                          {selectedIssue.status === 'fixed' ? 'Marked Fixed' : 'Mark as Fixed'}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              ) : null}
            </div>
          </section>
        </div>
      </main>

      <SiteFooter contextLabel={`Report ID // ${report.id}`} />
    </div>
  );
}
