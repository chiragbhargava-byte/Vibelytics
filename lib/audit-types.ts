export type AuditCategory = 'frontend' | 'backend' | 'database' | 'security' | 'seo';

export type IssueSeverity = 'Critical' | 'Warning' | 'Info';

export type IssueStatus = 'open' | 'fixed' | 'ignored';

export interface EvidenceLine {
  lineNumber: number;
  code: string;
  highlight?: boolean;
}

export interface AuditIssue {
  id: string;
  category: AuditCategory;
  severity: IssueSeverity;
  label: string;
  cwe: string;
  confidence: number;
  file: string;
  location: string;
  title: string;
  what: string;
  why: string;
  summary: string;
  impact: string;
  evidenceLines: EvidenceLine[];
  remediation: string;
  prompt: string;
  diffBefore: string;
  diffAfter: string;
  patchLines: string[];
  status: IssueStatus;
  lastCheckedText: string;
}

export interface AuditLogLine {
  tone: 'outline' | 'primary' | 'warning' | 'error' | 'surface';
  text: string;
}

export interface CategoryScores {
  frontend: number;
  backend: number;
  database: number;
  security: number;
  seo: number;
}

export interface AuditReport {
  id: string;
  createdAt: string;
  liveUrl: string;
  repoUrl: string;
  displayLiveHost: string;
  displayRepoSlug: string;
  isSample: boolean;
  durationSeconds: number;
  headline: string;
  description: string;
  baseOverallScore: number;
  scores: CategoryScores;
  logs: AuditLogLine[];
  issues: AuditIssue[];
}
