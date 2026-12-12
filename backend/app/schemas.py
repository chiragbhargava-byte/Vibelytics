from typing import Literal
from pydantic import BaseModel, Field

AnalysisEngineId = Literal["ui", "backend", "database", "security", "seo"]
SeverityLevel = Literal["critical", "high", "medium", "low", "info"]
ScanStatus = Literal["queued", "running", "completed", "failed"]
EngineRunStatus = Literal["idle", "running", "completed", "failed"]
DataSourceMode = Literal["demo", "api"]


class EngineStatus(BaseModel):
    id: AnalysisEngineId
    name: str
    description: str
    status: EngineRunStatus = "idle"
    progress: int = Field(default=0, ge=0, le=100)
    score: int = Field(default=100, ge=0, le=100)
    issuesCount: int = 0
    durationMs: int | None = None


class FindingEvidence(BaseModel):
    filePath: str | None = None
    lineRange: str | None = None
    snippet: str | None = None
    url: str | None = None
    requestMethod: str | None = None


class AuditFinding(BaseModel):
    id: str
    scanId: str
    engine: AnalysisEngineId
    severity: SeverityLevel
    title: str
    summary: str
    impact: str
    evidence: FindingEvidence
    suggestedFix: str
    fixPatch: str | None = None
    prompt: str | None = None
    confidence: int | None = Field(default=None, ge=0, le=100)
    cwe: str | None = None
    detectedAt: str


class ScanRecord(BaseModel):
    id: str
    projectName: str
    repoUrl: str
    websiteUrl: str
    branch: str = "main"
    status: ScanStatus
    healthScore: int = Field(default=100, ge=0, le=100)
    seoReadiness: int = Field(default=100, ge=0, le=100)
    totalIssues: int = 0
    severityCounts: dict[SeverityLevel, int]
    engines: list[EngineStatus]
    createdAt: str
    completedAt: str | None = None
    durationSeconds: int | None = None
    source: DataSourceMode = "api"


class EngineAverage(BaseModel):
    score: int
    openIssues: int
    trend: int


class DashboardSummary(BaseModel):
    totalScans: int
    scansDeltaPercent: int
    totalIssuesDetected: int
    criticalHighIssues: int
    resolvedIssuesCount: int
    averageHealthScore: int
    healthDeltaPoints: int
    engineAverages: dict[AnalysisEngineId, EngineAverage]
    recentScans: list[ScanRecord]
    topFindings: list[AuditFinding]
    source: DataSourceMode = "api"


class CreateScanPayload(BaseModel):
    repoUrl: str | None = None
    websiteUrl: str | None = None
    branch: str = "main"
    engines: list[AnalysisEngineId] | None = None


class CreateScanResponse(BaseModel):
    scanId: str
    status: ScanStatus
    source: DataSourceMode = "api"
    message: str


class ScanDetailResponse(BaseModel):
    scan: ScanRecord
    findings: list[AuditFinding]
