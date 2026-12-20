'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import type { AuditIssue } from '@/lib/audit-types';
import SiteNavbar from '@/components/SiteNavbar';
import SiteFooter from '@/components/SiteFooter';
import {
  getActiveReportSnapshot,
  getServerReportSnapshot,
  subscribeActiveReport,
  updateIssueInActiveReport,
} from '@/lib/audit-storage';

interface IssueDetailViewProps {
  issueId: string;
}

function getBadgeStyle(issue: AuditIssue): { label: string; className: string } {
  if (issue.status === 'fixed') {
    return {
      label: 'Fixed',
      className:
        'px-gutter-sm py-1 rounded-sm bg-primary-container text-on-primary-container font-label text-label-md uppercase',
    };
  }
  if (issue.status === 'ignored') {
    return {
      label: 'Ignored',
      className:
        'px-gutter-sm py-1 rounded-sm bg-surface-container border border-outline-variant text-outline font-label text-label-md uppercase',
    };
  }
  if (issue.severity === 'Critical') {
    return {
      label: 'Critical',
      className:
        'px-gutter-sm py-1 rounded-sm bg-error-container text-on-error-container font-label text-label-md uppercase',
    };
  }
  if (issue.severity === 'Warning') {
    return {
      label: 'Warning',
      className:
        'px-gutter-sm py-1 rounded-sm bg-warning/20 text-warning font-label text-label-md uppercase',
    };
  }
  return {
    label: 'Info',
    className:
      'px-gutter-sm py-1 rounded-sm bg-primary-container/20 text-primary font-label text-label-md uppercase',
  };
}

export default function IssueDetailView({ issueId }: IssueDetailViewProps) {
  const report = useSyncExternalStore(
    subscribeActiveReport,
    getActiveReportSnapshot,
    getServerReportSnapshot
  );

  const [remTab, setRemTab] = useState<'patch' | 'prompt'>('patch');
  const [copied, setCopied] = useState(false);
  const [isRetesting, setIsRetesting] = useState(false);
  const [retestNote, setRetestNote] = useState<string | null>(null);

  const issue = useMemo(() => {
    return (
      report.issues.find((i) => i.id === issueId) ?? report.issues[0] ?? null
    );
  }, [report.issues, issueId]);

  if (!issue) {
    return (
      <div className="min-h-screen bg-surface text-on-surface flex flex-col">
        <SiteNavbar actionLabel="New scan" />
        <main className="flex flex-1 flex-col items-center justify-center gap-gutter-md p-gutter-lg">
          <p className="font-headline text-title-lg">Issue not found</p>
          <Link
            href="/results"
            className="px-gutter-md py-2 rounded bg-primary-container text-on-primary-container font-label text-label-md uppercase"
          >
            Back to report
          </Link>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const badge = getBadgeStyle(issue);

  function handleCopyRemediation() {
    if (!issue) return;
    const text = remTab === 'patch' ? issue.patchLines.join('\n') : issue.prompt;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  }

  async function handleRetestFile() {
    if (!issue) return;
    setIsRetesting(true);
    setRetestNote(null);
    try {
      const res = await fetch('/api/retest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          liveUrl: report.liveUrl,
          repoUrl: report.repoUrl,
          file: issue.file,
          isSample: report.isSample,
        }),
      });
      const data = (await res.json()) as { checkedAt?: string; detail?: string; error?: string };
      if (res.ok && data.checkedAt) {
        updateIssueInActiveReport(issue.id, {
          lastCheckedText: data.checkedAt,
        });
        if (data.detail) setRetestNote(data.detail);
      } else {
        setRetestNote(data.error || 'Could not re-test right now.');
      }
    } catch {
      setRetestNote('Network error while re-testing.');
    } finally {
      setIsRetesting(false);
    }
  }

  function handleToggleIgnore() {
    if (!issue) return;
    const nextStatus = issue.status === 'ignored' ? 'open' : 'ignored';
    updateIssueInActiveReport(issue.id, { status: nextStatus });
  }

  function handleToggleResolve() {
    if (!issue) return;
    const nextStatus = issue.status === 'fixed' ? 'open' : 'fixed';
    updateIssueInActiveReport(issue.id, { status: nextStatus });
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SiteNavbar actionLabel="New scan" />

      <main className="flex-1 py-10 md:py-14">
        <div className="max-w-5xl mx-auto px-gutter-lg md:px-page-margin flex flex-col gap-gutter-xl">
          {/* Issue Title & Tags */}
          <section className="flex flex-col gap-gutter-md pb-gutter-lg border-b border-outline-variant">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className={badge.className}>{badge.label}</span>
                <span className="px-gutter-sm py-1 rounded-sm bg-surface-container border border-outline-variant font-label text-label-md text-on-surface-variant uppercase">
                  {issue.label}
                </span>
                <span className="font-label text-label-md text-outline uppercase">{issue.cwe}</span>
              </div>

              <span className="font-label text-label-md text-outline uppercase">
                {isRetesting ? `Scanning ${issue.file}...` : issue.lastCheckedText}
              </span>
            </div>

            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
              {issue.title}
            </h1>
            {retestNote && (
              <p className="font-label text-label-md text-primary">{retestNote}</p>
            )}
          </section>

          {/* 2-Column Metadata Bar (Confidence & Location) */}
          <section className="grid grid-cols-1 sm:grid-cols-2 rounded-md bg-surface-container-low border border-outline-variant overflow-hidden">
            <div className="p-gutter-lg flex flex-col gap-gutter-xs border-b sm:border-b-0 sm:border-r border-outline-variant">
              <span className="font-label text-label-md text-outline uppercase">Confidence</span>
              <span className="font-headline text-headline-md text-primary tabular-nums">
                {issue.confidence}%
              </span>
            </div>
            <div className="p-gutter-lg flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-outline uppercase">Location</span>
              <span className="font-label text-body-md text-on-surface break-all">
                {issue.location}
              </span>
            </div>
          </section>

          {/* Summary & Impact */}
          <section className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-outline uppercase">Summary</span>
              <p className="font-body text-body-lg text-on-surface text-pretty">
                {issue.summary}
              </p>
            </div>

            <div className="p-gutter-lg rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-outline uppercase">Impact</span>
              <p className="font-body text-body-md text-on-surface-variant text-pretty">
                {issue.impact}
              </p>
            </div>
          </section>

          {/* Evidence Code Block */}
          <section className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-outline uppercase">Evidence</span>
            <div className="p-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant font-label text-body-sm overflow-x-auto leading-relaxed">
              {issue.evidenceLines.map((line, idx) => (
                <div
                  key={`${line.lineNumber}-${idx}`}
                  className={
                    line.highlight
                      ? 'text-error'
                      : idx % 2 === 1
                        ? 'text-on-surface-variant'
                        : 'text-outline'
                  }
                >
                  <span className="inline-block w-8 select-none tabular-nums opacity-70">
                    {line.lineNumber}
                  </span>
                  <span>{line.code}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Remediation + Suggested Patch / AI Prompt */}
          <section className="flex flex-col gap-gutter-md pt-gutter-md border-t border-outline-variant">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-primary uppercase">Remediation</span>
              <p className="font-body text-body-md text-on-surface text-pretty">
                {issue.remediation}
              </p>
            </div>

            <div className="rounded-md bg-surface-container-low border border-outline-variant overflow-hidden">
              <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
                <div role="tablist" aria-label="Remediation format" className="inline-flex gap-gutter-lg">
                  <button
                    role="tab"
                    id="tab-patch"
                    aria-selected={remTab === 'patch'}
                    aria-controls="panel-patch"
                    type="button"
                    onClick={() => setRemTab('patch')}
                    className={`pb-gutter-xs border-b-2 font-label uppercase transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      remTab === 'patch'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <span className="font-label text-label-lg">Suggested Patch</span>
                  </button>
                  <button
                    role="tab"
                    id="tab-prompt"
                    aria-selected={remTab === 'prompt'}
                    aria-controls="panel-prompt"
                    type="button"
                    onClick={() => setRemTab('prompt')}
                    className={`pb-gutter-xs border-b-2 font-label uppercase transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      remTab === 'prompt'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <span className="font-label text-label-lg">AI Editor Prompt</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyRemediation}
                  className="font-label text-label-md text-primary hover:text-on-surface uppercase transition-colors duration-150 cursor-pointer"
                >
                  {copied ? 'Copied!' : remTab === 'patch' ? 'Copy Patch' : 'Copy Prompt'}
                </button>
              </div>

              {remTab === 'patch' ? (
                <div
                  id="panel-patch"
                  role="tabpanel"
                  aria-labelledby="tab-patch"
                  className="p-gutter-lg bg-surface-container-lowest font-label text-body-sm overflow-x-auto leading-relaxed"
                >
                  {issue.patchLines.map((line, idx) => (
                    <div
                      key={idx}
                      className={
                        line.startsWith('+')
                          ? 'text-primary'
                          : line.startsWith('-')
                            ? 'text-error'
                            : 'text-outline'
                      }
                    >
                      {line}
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  id="panel-prompt"
                  role="tabpanel"
                  aria-labelledby="tab-prompt"
                  className="p-gutter-lg bg-surface-container-lowest"
                >
                  <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
                    {issue.prompt}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Key Actions Footer Bar */}
          <section className="p-gutter-lg rounded-md bg-surface-container-low border border-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={handleRetestFile}
                disabled={isRetesting}
                className="inline-flex items-center justify-center px-gutter-md py-2.5 rounded bg-surface-container border border-outline-variant text-on-surface font-label uppercase transition-colors duration-150 hover:border-primary hover:text-primary whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
              >
                <span className="font-label text-label-md">
                  {isRetesting ? 'Testing...' : 'Re-test File'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleIgnore}
                className="inline-flex items-center justify-center px-gutter-md py-2.5 rounded bg-surface-container border border-outline-variant text-on-surface-variant font-label uppercase transition-colors duration-150 hover:border-outline hover:text-on-surface whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="font-label text-label-md">
                  {issue.status === 'ignored' ? 'Ignored' : 'Ignore Risk'}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleResolve}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded bg-primary-container text-on-primary-container font-label uppercase tracking-wider transition-colors duration-150 hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="font-label text-label-md">
                {issue.status === 'fixed' ? 'Fixed' : 'Mark as Fixed'}
              </span>
            </button>
          </section>
        </div>
      </main>
      <SiteFooter contextLabel={`Issue // ${issue.id}`} />
    </div>
  );
}
