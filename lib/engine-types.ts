export type AnalysisEngineId = 'ui' | 'backend' | 'database' | 'security' | 'seo';

export type SeverityLevel = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type ScanStatus = 'queued' | 'running' | 'completed' | 'failed';

export type DataSourceMode = 'demo' | 'api';

export interface EngineStatus {
  id: AnalysisEngineId;
  name: string;
  description: string;
  status: 'idle' | 'running' | 'completed' | 'failed';
  progress: number;
  score: number;
  issuesCount: number;
  durationMs?: number;
}

export interface FindingEvidence {
  filePath?: string;
  lineRange?: string;
  snippet?: string;
  url?: string;
  requestMethod?: string;
}

export interface AuditFinding {
  id: string;
  scanId: string;
  engine: AnalysisEngineId;
  severity: SeverityLevel;
  title: string;
  summary: string;
  impact: string;
  evidence: FindingEvidence;
  suggestedFix: string;
  fixPatch?: string;
  prompt?: string;
  confidence?: number;
  cwe?: string;
  detectedAt: string;
}

export interface ScanRecord {
  id: string;
  projectName: string;
  repoUrl: string;
  websiteUrl: string;
  branch: string;
  status: ScanStatus;
  healthScore: number;
  seoReadiness: number;
  totalIssues: number;
  severityCounts: Record<SeverityLevel, number>;
  engines: EngineStatus[];
  createdAt: string;
  completedAt?: string;
  durationSeconds?: number;
  source: DataSourceMode;
}

export interface CreateScanPayload {
  repoUrl?: string;
  websiteUrl?: string;
  branch?: string;
  engines?: AnalysisEngineId[];
}

export interface CreateScanResponse {
  scanId: string;
  status: ScanStatus;
  source: DataSourceMode;
  message: string;
}

export interface ScanDetailResponse {
  scan: ScanRecord;
  findings: AuditFinding[];
}

export type ScanStreamEvent =
  | { type: 'snapshot'; scan: ScanRecord }
  | { type: 'scan_started'; scanId: string }
  | {
      type: 'engine_progress';
      scanId: string;
      engineId: AnalysisEngineId;
      status: string;
      progress: number;
      score?: number;
    }
  | { type: 'log'; tone?: string; text: string }
  | { type: 'scan_completed'; scanId: string }
  | { type: 'scan_failed'; scanId: string };
