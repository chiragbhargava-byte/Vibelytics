import type { AuditIssue, AuditLogLine, AuditReport, IssueSeverity } from './audit-types';
import type { AnalysisEngineId, AuditFinding, ScanDetailResponse, SeverityLevel } from './engine-types';

const ENGINE_TO_CATEGORY: Record<AnalysisEngineId, AuditIssue['category']> = {
  ui: 'frontend',
  backend: 'backend',
  database: 'database',
  security: 'security',
  seo: 'seo',
};

const CATEGORY_LABEL: Record<AuditIssue['category'], string> = {
  frontend: 'Frontend',
  backend: 'Backend',
  database: 'Database',
  security: 'Security',
  seo: 'SEO Rank',
};

function mapSeverity(level: SeverityLevel): IssueSeverity {
  if (level === 'critical' || level === 'high') return 'Critical';
  if (level === 'medium') return 'Warning';
  return 'Info';
}

function hostOf(url: string, fallback: string): string {
  if (!url) return fallback;
  return url.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

function engineScore(detail: ScanDetailResponse, id: AnalysisEngineId): number {
  return detail.scan.engines.find((engine) => engine.id === id)?.score ?? 100;
}

function findingToIssue(finding: AuditFinding, index: number): AuditIssue {
  const category = ENGINE_TO_CATEGORY[finding.engine];
  const file = finding.evidence.filePath || finding.evidence.url || 'live HTML';
  const location = finding.evidence.lineRange
    ? `${file}:${finding.evidence.lineRange}`
    : file;
  const snippet = finding.evidence.snippet?.trim();
  const patchLines = finding.fixPatch
    ? finding.fixPatch.split('\n').filter(Boolean).slice(0, 12)
    : [];
  const minus = patchLines.find((line) => line.startsWith('-')) ?? '';
  const plus = patchLines.find((line) => line.startsWith('+')) ?? '';

  return {
    id: finding.id || String(index),
    category,
    severity: mapSeverity(finding.severity),
    label: CATEGORY_LABEL[category],
    cwe: finding.cwe || 'CHK-01',
    confidence: finding.confidence ?? 90,
    file,
    location,
    title: finding.title,
    what: finding.summary,
    why: finding.impact,
    summary: finding.summary,
    impact: finding.impact,
    evidenceLines: snippet
      ? [{ lineNumber: 1, code: snippet, highlight: true }]
      : [{ lineNumber: 1, code: file }],
    remediation: finding.suggestedFix,
    prompt: finding.prompt || `"${finding.suggestedFix}"`,
    diffBefore: minus || `- ${finding.suggestedFix}`,
    diffAfter: plus || `+ ${finding.suggestedFix}`,
    patchLines:
      patchLines.length > 0
        ? patchLines
        : [`// ${file}`, `+ ${finding.suggestedFix}`],
    status: 'open',
    lastCheckedText: 'Checked just now',
  };
}

export function mapScanDetailToReport(
  detail: ScanDetailResponse,
  logs: AuditLogLine[] = []
): AuditReport {
  const { scan, findings } = detail;
  const critical = findings.filter((f) => f.severity === 'critical' || f.severity === 'high').length;
  const headline =
    critical > 0
      ? `${critical} critical fix${critical === 1 ? '' : 'es'} before you launch`
      : findings.length > 0
        ? `${findings.length} improvements worth shipping`
        : 'No high-severity issues found';

  const fallbackLogs: AuditLogLine[] = [
    { tone: 'outline', text: `> Connected to ${scan.websiteUrl || scan.repoUrl}` },
    { tone: 'primary', text: `> Health score ${scan.healthScore}/100 · SEO readiness ${scan.seoReadiness}/100` },
    { tone: 'primary', text: `> ${findings.length} findings across five engines` },
  ];

  return {
    id: scan.id.replace('scan-', 'VBL-').toUpperCase(),
    createdAt: scan.createdAt,
    liveUrl: scan.websiteUrl,
    repoUrl: scan.repoUrl,
    displayLiveHost: hostOf(scan.websiteUrl, 'No live URL provided'),
    displayRepoSlug: hostOf(scan.repoUrl, 'No repo linked'),
    isSample: false,
    durationSeconds: scan.durationSeconds ?? 1,
    headline,
    description:
      'Findings come from live HTTP, public GitHub files, and SEO ranking-readiness checks — not dummy data.',
    baseOverallScore: scan.healthScore,
    scores: {
      frontend: engineScore(detail, 'ui'),
      backend: engineScore(detail, 'backend'),
      database: engineScore(detail, 'database'),
      security: engineScore(detail, 'security'),
      seo: engineScore(detail, 'seo'),
    },
    logs: logs.length > 0 ? logs : fallbackLogs,
    issues: findings.map(findingToIssue),
  };
}
