from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from urllib.parse import urlparse
import uuid

from app.schemas import (
    AnalysisEngineId,
    AuditFinding,
    DashboardSummary,
    EngineAverage,
    EngineStatus,
    ScanRecord,
    SeverityLevel,
)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def default_engines() -> list[EngineStatus]:
    return [
        EngineStatus(
            id="ui",
            name="UI & Accessibility",
            description="HTML metadata, viewport, and basic render checks",
            status="idle",
            progress=0,
            score=100,
            issuesCount=0,
        ),
        EngineStatus(
            id="backend",
            name="Backend & APIs",
            description="HTTP status, latency, and header disclosure checks",
            status="idle",
            progress=0,
            score=100,
            issuesCount=0,
        ),
        EngineStatus(
            id="database",
            name="Database & Schema",
            description="Repository metadata & schema inspection readiness",
            status="idle",
            progress=0,
            score=100,
            issuesCount=0,
        ),
        EngineStatus(
            id="security",
            name="Security & Secrets",
            description="TLS, CSP, HSTS, CORS, and security headers",
            status="idle",
            progress=0,
            score=100,
            issuesCount=0,
        ),
    ]


class ScanStore:
    def __init__(self) -> None:
        self._scans: dict[str, ScanRecord] = {}
        self._findings: dict[str, list[AuditFinding]] = {}
        self._events: dict[str, list[asyncio.Queue[dict]]] = {}

    def create_scan(self, repo_url: str, website_url: str, branch: str = "main") -> ScanRecord:
        scan_id = f"scan-{uuid.uuid4().hex[:8]}"
        parsed_repo = urlparse(repo_url)
        segments = [seg for seg in parsed_repo.path.split("/") if seg]
        project_name = segments[1] if len(segments) >= 2 else parsed_repo.netloc

        record = ScanRecord(
            id=scan_id,
            projectName=project_name,
            repoUrl=repo_url.rstrip("/"),
            websiteUrl=website_url.rstrip("/"),
            branch=branch or "main",
            status="queued",
            healthScore=100,
            totalIssues=0,
            severityCounts={
                "critical": 0,
                "high": 0,
                "medium": 0,
                "low": 0,
                "info": 0,
            },
            engines=default_engines(),
            createdAt=utc_now_iso(),
            source="api",
        )
        self._scans[scan_id] = record
        self._findings[scan_id] = []
        return record

    def get_scan(self, scan_id: str) -> ScanRecord | None:
        return self._scans.get(scan_id)

    def list_scans(self) -> list[ScanRecord]:
        return sorted(
            self._scans.values(),
            key=lambda s: s.createdAt,
            reverse=True,
        )

    def get_findings(self, scan_id: str) -> list[AuditFinding]:
        return list(self._findings.get(scan_id, []))

    def add_finding(self, scan_id: str, finding: AuditFinding) -> None:
        self._findings.setdefault(scan_id, []).append(finding)

    def subscribe(self, scan_id: str) -> asyncio.Queue[dict]:
        queue: asyncio.Queue[dict] = asyncio.Queue()
        self._events.setdefault(scan_id, []).append(queue)
        return queue

    def unsubscribe(self, scan_id: str, queue: asyncio.Queue[dict]) -> None:
        queues = self._events.get(scan_id, [])
        if queue in queues:
            queues.remove(queue)

    async def publish(self, scan_id: str, event: dict) -> None:
        for queue in list(self._events.get(scan_id, [])):
            await queue.put(event)

    def recompute_scan_metrics(self, scan_id: str) -> ScanRecord | None:
        scan = self._scans.get(scan_id)
        if not scan:
            return None

        findings = self._findings.get(scan_id, [])
        severity_counts: dict[SeverityLevel, int] = {
            "critical": 0,
            "high": 0,
            "medium": 0,
            "low": 0,
            "info": 0,
        }
        engine_penalties: dict[AnalysisEngineId, int] = {
            "ui": 0,
            "backend": 0,
            "database": 0,
            "security": 0,
        }
        engine_counts: dict[AnalysisEngineId, int] = {
            "ui": 0,
            "backend": 0,
            "database": 0,
            "security": 0,
        }
        weights: dict[SeverityLevel, int] = {
            "critical": 25,
            "high": 15,
            "medium": 8,
            "low": 3,
            "info": 0,
        }

        for f in findings:
            severity_counts[f.severity] += 1
            engine_counts[f.engine] += 1
            engine_penalties[f.engine] += weights[f.severity]

        for engine in scan.engines:
            engine.issuesCount = engine_counts[engine.id]
            engine.score = max(0, 100 - engine_penalties[engine.id])

        scan.severityCounts = severity_counts
        scan.totalIssues = len(findings)
        if scan.engines:
            scan.healthScore = round(
                sum(e.score for e in scan.engines) / len(scan.engines)
            )
        return scan

    def get_dashboard_summary(self) -> DashboardSummary:
        scans = self.list_scans()
        all_findings: list[AuditFinding] = []
        for scan in scans:
            all_findings.extend(self._findings.get(scan.id, []))

        total_scans = len(scans)
        total_issues = sum(s.totalIssues for s in scans)
        critical_high = sum(
            s.severityCounts["critical"] + s.severityCounts["high"] for s in scans
        )
        avg_health = (
            round(sum(s.healthScore for s in scans) / total_scans)
            if total_scans > 0
            else 100
        )

        engine_averages: dict[AnalysisEngineId, EngineAverage] = {}
        for engine_id in ("ui", "backend", "database", "security"):
            if total_scans > 0:
                scores = [
                    e.score
                    for s in scans
                    for e in s.engines
                    if e.id == engine_id
                ]
                issues = [
                    e.issuesCount
                    for s in scans
                    for e in s.engines
                    if e.id == engine_id
                ]
                engine_averages[engine_id] = EngineAverage(
                    score=round(sum(scores) / len(scores)) if scores else 100,
                    openIssues=sum(issues),
                    trend=0,
                )
            else:
                engine_averages[engine_id] = EngineAverage(
                    score=100, openIssues=0, trend=0
                )

        severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3, "info": 4}
        top_findings = sorted(
            all_findings,
            key=lambda f: severity_order.get(f.severity, 5),
        )[:4]

        return DashboardSummary(
            totalScans=total_scans,
            scansDeltaPercent=0,
            totalIssuesDetected=total_issues,
            criticalHighIssues=critical_high,
            resolvedIssuesCount=0,
            averageHealthScore=avg_health,
            healthDeltaPoints=0,
            engineAverages=engine_averages,
            recentScans=scans[:10],
            topFindings=top_findings,
            source="api",
        )


store = ScanStore()
