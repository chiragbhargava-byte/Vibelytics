from __future__ import annotations

import time
from urllib.parse import urlparse
import uuid
import httpx

from app.config import settings
from app.schemas import AnalysisEngineId, AuditFinding, FindingEvidence, SeverityLevel
from app.store import ScanStore, utc_now_iso


def _make_finding(
    scan_id: str,
    engine: AnalysisEngineId,
    severity: SeverityLevel,
    title: str,
    summary: str,
    impact: str,
    suggested_fix: str,
    evidence: FindingEvidence,
    confidence: int = 90,
    cwe: str | None = None,
) -> AuditFinding:
    return AuditFinding(
        id=f"fnd-{uuid.uuid4().hex[:8]}",
        scanId=scan_id,
        engine=engine,
        severity=severity,
        title=title,
        summary=summary,
        impact=impact,
        evidence=evidence,
        suggestedFix=suggested_fix,
        confidence=confidence,
        cwe=cwe,
        detectedAt=utc_now_iso(),
    )


async def _set_engine_state(
    store: ScanStore,
    scan_id: str,
    engine_id: AnalysisEngineId,
    status: str,
    progress: int,
    duration_ms: int | None = None,
) -> None:
    scan = store.get_scan(scan_id)
    if not scan:
        return
    for engine in scan.engines:
        if engine.id == engine_id:
            engine.status = status  # type: ignore[assignment]
            engine.progress = progress
            if duration_ms is not None:
                engine.durationMs = duration_ms
    store.recompute_scan_metrics(scan_id)
    await store.publish(
        scan_id,
        {
            "type": "engine_progress",
            "scanId": scan_id,
            "engineId": engine_id,
            "status": status,
            "progress": progress,
        },
    )


async def run_live_audit(store: ScanStore, scan_id: str) -> None:
    """
    Runs lightweight, real HTTP & public GitHub metadata checks.
    Never fabricates vulnerabilities: only reports observed HTTP/repo facts
    or explicitly notes when a target could not be reached.
    """
    scan = store.get_scan(scan_id)
    if not scan:
        return

    started = time.monotonic()
    scan.status = "running"
    await store.publish(scan_id, {"type": "scan_started", "scanId": scan_id})

    response: httpx.Response | None = None
    http_error: str | None = None
    http_elapsed_ms = 0

    async with httpx.AsyncClient(
        timeout=settings.http_timeout_seconds,
        follow_redirects=True,
        headers={"User-Agent": "Vibelytics-Auditor/1.0"},
    ) as client:
        # 1. UI & Accessibility (HTML metadata check)
        await _set_engine_state(store, scan_id, "ui", "running", 25)
        t0 = time.monotonic()
        try:
            response = await client.get(scan.websiteUrl)
            http_elapsed_ms = int((time.monotonic() - t0) * 1000)
            html = response.text[:100_000].lower()

            if "<meta name=\"viewport\"" not in html and "name='viewport'" not in html:
                store.add_finding(
                    scan_id,
                    _make_finding(
                        scan_id=scan_id,
                        engine="ui",
                        severity="medium",
                        title="Missing responsive viewport meta tag",
                        summary="The HTML document did not include a <meta name=\"viewport\"> tag.",
                        impact="Mobile browsers may render the page zoomed out at desktop width.",
                        suggested_fix="Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" /> to your root document.",
                        evidence=FindingEvidence(url=str(response.url), requestMethod="GET"),
                        confidence=95,
                    ),
                )
            if "<title" not in html:
                store.add_finding(
                    scan_id,
                    _make_finding(
                        scan_id=scan_id,
                        engine="ui",
                        severity="low",
                        title="Missing <title> tag in HTML response",
                        summary="The initial HTML response does not contain a <title> element.",
                        impact="Search engines and browser tabs cannot display a page title.",
                        suggested_fix="Export a metadata title in your root Next.js layout or page.",
                        evidence=FindingEvidence(url=str(response.url), requestMethod="GET"),
                        confidence=95,
                    ),
                )
            if "name=\"description\"" not in html and "name='description'" not in html:
                store.add_finding(
                    scan_id,
                    _make_finding(
                        scan_id=scan_id,
                        engine="ui",
                        severity="low",
                        title="Missing meta description tag",
                        summary="The initial HTML response omits <meta name=\"description\">.",
                        impact="Search results and link previews fall back to arbitrary page text.",
                        suggested_fix="Add metadata.description in src/app/layout.tsx.",
                        evidence=FindingEvidence(url=str(response.url), requestMethod="GET"),
                        confidence=92,
                    ),
                )
        except httpx.HTTPError as exc:
            http_elapsed_ms = int((time.monotonic() - t0) * 1000)
            http_error = str(exc)
            store.add_finding(
                scan_id,
                _make_finding(
                    scan_id=scan_id,
                    engine="ui",
                    severity="info",
                    title="Target website unreachable during HTTP check",
                    summary=f"Could not fetch {scan.websiteUrl}: {http_error}",
                    impact="Live HTML and header checks could not be evaluated.",
                    suggested_fix="Verify the deployment URL is publicly reachable from the backend host.",
                    evidence=FindingEvidence(url=scan.websiteUrl, requestMethod="GET"),
                    confidence=100,
                ),
            )
        await _set_engine_state(store, scan_id, "ui", "completed", 100, http_elapsed_ms)

        # 2. Backend & APIs (HTTP status & header disclosure)
        await _set_engine_state(store, scan_id, "backend", "running", 30)
        t1 = time.monotonic()
        if response is not None:
            if response.status_code >= 500:
                store.add_finding(
                    scan_id,
                    _make_finding(
                        scan_id=scan_id,
                        engine="backend",
                        severity="high",
                        title=f"Target returned HTTP {response.status_code}",
                        summary=f"GET {response.url} responded with server error status {response.status_code}.",
                        impact="Users visiting the root deployment URL encounter a server error.",
                        suggested_fix="Inspect server logs and health checks for the failing route.",
                        evidence=FindingEvidence(url=str(response.url), requestMethod="GET"),
                        confidence=100,
                    ),
                )
            powered_by = response.headers.get("x-powered-by")
            if powered_by:
                store.add_finding(
                    scan_id,
                    _make_finding(
                        scan_id=scan_id,
                        engine="backend",
                        severity="low",
                        title="Framework version exposed via X-Powered-By header",
                        summary=f"Response includes X-Powered-By: {powered_by}.",
                        impact="Exposes backend runtime details to automated scanners.",
                        suggested_fix="Disable X-Powered-By in Next.js (poweredByHeader: false) or reverse proxy config.",
                        evidence=FindingEvidence(
                            url=str(response.url),
                            requestMethod="GET",
                            snippet=f"X-Powered-By: {powered_by}",
                        ),
                        confidence=98,
                        cwe="CWE-200",
                    ),
                )
        await _set_engine_state(
            store,
            scan_id,
            "backend",
            "completed",
            100,
            int((time.monotonic() - t1) * 1000) + 15,
        )

        # 3. Database & Schema (public GitHub repo metadata check)
        await _set_engine_state(store, scan_id, "database", "running", 35)
        t2 = time.monotonic()
        parsed_repo = urlparse(scan.repoUrl)
        segments = [seg for seg in parsed_repo.path.split("/") if seg]
        if len(segments) >= 2:
            owner, repo = segments[0], segments[1].removesuffix(".git")
            try:
                gh_resp = await client.get(
                    f"https://api.github.com/repos/{owner}/{repo}",
                    headers={"Accept": "application/vnd.github+json"},
                )
                if gh_resp.status_code == 404:
                    store.add_finding(
                        scan_id,
                        _make_finding(
                            scan_id=scan_id,
                            engine="database",
                            severity="info",
                            title="GitHub repository not publicly accessible",
                            summary=f"GitHub API returned 404 for {owner}/{repo} (private or non-existent).",
                            impact="Static schema, migration, and RLS checks require an authenticated repository token.",
                            suggested_fix="Provide a GitHub token or verify the repository path is public.",
                            evidence=FindingEvidence(url=scan.repoUrl, requestMethod="GET"),
                            confidence=100,
                        ),
                    )
            except httpx.HTTPError as exc:
                store.add_finding(
                    scan_id,
                    _make_finding(
                        scan_id=scan_id,
                        engine="database",
                        severity="info",
                        title="GitHub API unreachable from backend",
                        summary=f"Could not query GitHub metadata for {owner}/{repo}: {exc}",
                        impact="Static codebase and schema checks were skipped.",
                        suggested_fix="Ensure outbound HTTPS access to api.github.com is available.",
                        evidence=FindingEvidence(url=scan.repoUrl, requestMethod="GET"),
                        confidence=100,
                    ),
                )
        await _set_engine_state(
            store,
            scan_id,
            "database",
            "completed",
            100,
            int((time.monotonic() - t2) * 1000) + 20,
        )

        # 4. Security & Secrets (TLS & HTTP security headers)
        await _set_engine_state(store, scan_id, "security", "running", 40)
        t3 = time.monotonic()
        if scan.websiteUrl.startswith("http://"):
            store.add_finding(
                scan_id,
                _make_finding(
                    scan_id=scan_id,
                    engine="security",
                    severity="high",
                    title="Deployment URL uses unencrypted HTTP",
                    summary=f"{scan.websiteUrl} is configured with http:// instead of https://.",
                    impact="Traffic and session cookies can be intercepted in transit.",
                    suggested_fix="Serve the application exclusively over HTTPS with HSTS enabled.",
                    evidence=FindingEvidence(url=scan.websiteUrl, requestMethod="GET"),
                    confidence=100,
                    cwe="CWE-319",
                ),
            )

        if response is not None:
            headers = {k.lower(): v for k, v in response.headers.items()}
            if "content-security-policy" not in headers:
                store.add_finding(
                    scan_id,
                    _make_finding(
                        scan_id=scan_id,
                        engine="security",
                        severity="medium",
                        title="Missing Content-Security-Policy (CSP) header",
                        summary="The HTTP response does not include a Content-Security-Policy header.",
                        impact="Increases exposure to cross-site scripting (XSS) and unauthorized script injection.",
                        suggested_fix="Configure a strict Content-Security-Policy header in next.config.ts or your edge proxy.",
                        evidence=FindingEvidence(url=str(response.url), requestMethod="GET"),
                        confidence=96,
                        cwe="CWE-693",
                    ),
                )
            if "x-content-type-options" not in headers:
                store.add_finding(
                    scan_id,
                    _make_finding(
                        scan_id=scan_id,
                        engine="security",
                        severity="low",
                        title="Missing X-Content-Type-Options: nosniff header",
                        summary="The HTTP response omits X-Content-Type-Options.",
                        impact="Browsers may MIME-sniff responses away from the declared Content-Type.",
                        suggested_fix="Set X-Content-Type-Options: nosniff on all HTTP responses.",
                        evidence=FindingEvidence(url=str(response.url), requestMethod="GET"),
                        confidence=96,
                        cwe="CWE-16",
                    ),
                )
            if headers.get("access-control-allow-origin") == "*":
                store.add_finding(
                    scan_id,
                    _make_finding(
                        scan_id=scan_id,
                        engine="security",
                        severity="medium",
                        title="Wildcard Access-Control-Allow-Origin: * header",
                        summary="The response allows cross-origin reads from any origin (*).",
                        impact="If sensitive data is returned on this endpoint, any third-party site can read it.",
                        suggested_fix="Restrict Access-Control-Allow-Origin to trusted application origins.",
                        evidence=FindingEvidence(
                            url=str(response.url),
                            requestMethod="GET",
                            snippet="Access-Control-Allow-Origin: *",
                        ),
                        confidence=95,
                        cwe="CWE-942",
                    ),
                )
        await _set_engine_state(
            store,
            scan_id,
            "security",
            "completed",
            100,
            int((time.monotonic() - t3) * 1000) + 15,
        )

    scan.status = "completed"
    scan.completedAt = utc_now_iso()
    scan.durationSeconds = max(1, int(time.monotonic() - started))
    store.recompute_scan_metrics(scan_id)
    await store.publish(scan_id, {"type": "scan_completed", "scanId": scan_id})
