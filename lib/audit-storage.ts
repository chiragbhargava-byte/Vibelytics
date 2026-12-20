'use client';

import type { AuditReport, IssueStatus } from './audit-types';
import { createSampleAuditReport } from './sample-audit';

const STORAGE_KEY_ACTIVE = 'vibelytics_active_report_v1';
const STORAGE_KEY_HISTORY = 'vibelytics_history_v1';

const DEFAULT_SAMPLE_REPORT: AuditReport = createSampleAuditReport();
let cachedReportRaw: string | null = null;
let cachedReportObj: AuditReport = DEFAULT_SAMPLE_REPORT;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

export function subscribeActiveReport(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== 'undefined') {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY_ACTIVE) {
        cachedReportRaw = null;
        listener();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  }
  return () => {
    listeners.delete(listener);
  };
}

export function getActiveReportSnapshot(): AuditReport {
  if (typeof window === 'undefined') {
    return DEFAULT_SAMPLE_REPORT;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_ACTIVE);
    if (!raw) {
      return DEFAULT_SAMPLE_REPORT;
    }
    if (raw === cachedReportRaw) {
      return cachedReportObj;
    }
    const parsed = JSON.parse(raw) as AuditReport;
    if (!parsed || !Array.isArray(parsed.issues)) {
      return DEFAULT_SAMPLE_REPORT;
    }
    cachedReportRaw = raw;
    cachedReportObj = parsed;
    return parsed;
  } catch {
    return DEFAULT_SAMPLE_REPORT;
  }
}

export function getServerReportSnapshot(): AuditReport {
  return DEFAULT_SAMPLE_REPORT;
}

export function saveActiveReport(report: AuditReport): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(report);
    window.localStorage.setItem(STORAGE_KEY_ACTIVE, serialized);
    cachedReportRaw = serialized;
    cachedReportObj = report;

    const existingRaw = window.localStorage.getItem(STORAGE_KEY_HISTORY);
    const existing: AuditReport[] = existingRaw ? JSON.parse(existingRaw) : [];
    const filtered = existing.filter((r) => r.id !== report.id);
    const updated = [report, ...filtered].slice(0, 6);
    window.localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(updated));
    notifyListeners();
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveReport(): AuditReport {
  return getActiveReportSnapshot();
}

export function loadReportHistory(): AuditReport[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AuditReport[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function updateIssueInActiveReport(
  issueId: string,
  updates: { status?: IssueStatus; lastCheckedText?: string }
): AuditReport {
  const report = loadActiveReport();
  const nextIssues = report.issues.map((issue) =>
    issue.id === issueId ? { ...issue, ...updates } : issue
  );
  const nextReport: AuditReport = { ...report, issues: nextIssues };
  saveActiveReport(nextReport);
  return nextReport;
}

export function computeAdjustedScore(report: AuditReport): {
  overallScore: number;
  fixedCount: number;
  totalCount: number;
} {
  const totalCount = report.issues.length;
  const fixedCount = report.issues.filter((i) => i.status === 'fixed').length;
  if (totalCount === 0) {
    return { overallScore: report.baseOverallScore, fixedCount: 0, totalCount: 0 };
  }
  const remainingGap = Math.max(0, 100 - report.baseOverallScore);
  const gained = Math.round((fixedCount / totalCount) * remainingGap);
  const overallScore = Math.min(100, report.baseOverallScore + gained);
  return { overallScore, fixedCount, totalCount };
}
