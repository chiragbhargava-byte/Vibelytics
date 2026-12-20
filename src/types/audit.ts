export type AnalysisEngineId = "ui" | "backend" | "database" | "security";

export type SeverityLevel = "critical" | "high" | "medium" | "low" | "info";

export type ScanStatus = "queued" | "running" | "completed" | "failed";

export type DataSourceMode = "demo" | "api";

export interface EngineStatus {
  id: AnalysisEngineId;
  name: string;
  description: string;
  status: "idle" | "running" | "completed" | "failed";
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
  totalIssues: number;
  severityCounts: Record<SeverityLevel, number>;
  engines: EngineStatus[];
  createdAt: string;
  completedAt?: string;
  durationSeconds?: number;
  source: DataSourceMode;
}

export interface DashboardSummary {
  totalScans: number;
  scansDeltaPercent: number;
  totalIssuesDetected: number;
  criticalHighIssues: number;
  resolvedIssuesCount: number;
  averageHealthScore: number;
  healthDeltaPoints: number;
  engineAverages: Record<
    AnalysisEngineId,
    {
      score: number;
      openIssues: number;
      trend: number;
    }
  >;
  recentScans: ScanRecord[];
  topFindings: AuditFinding[];
  source: DataSourceMode;
}

export interface CreateScanPayload {
  repoUrl: string;
  websiteUrl: string;
  branch?: string;
  engines?: AnalysisEngineId[];
}

export interface CreateScanResponse {
  scanId: string;
  status: ScanStatus;
  source: DataSourceMode;
  message: string;
}
