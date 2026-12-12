from __future__ import annotations

import time
import uuid

import httpx

from app.config import settings
from app.probes import LiveSiteProbe, RepoFile, RepoProbe, probe_github_repo, probe_live_site
from app.schemas import AnalysisEngineId, AuditFinding, FindingEvidence, SeverityLevel
from app.store import ScanStore, utc_now_iso


def _finding(
    scan_id: str,
    engine: AnalysisEngineId,
    severity: SeverityLevel,
    title: str,
    summary: str,
    impact: str,
    suggested_fix: str,
    evidence: FindingEvidence,
    prompt: str | None = None,
    fix_patch: str | None = None,
    confidence: int = 90,
    cwe: str | None = None,
) -> AuditFinding:
    auto_prompt = prompt or (
        f'Fix this {engine} issue in my vibe-coded app: {title}. {suggested_fix}'
    )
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
        fixPatch=fix_patch,
        prompt=auto_prompt,
        confidence=confidence,
        cwe=cwe,
        detectedAt=utc_now_iso(),
    )


async def _set_engine(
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
    engine_score = 100
    for engine in scan.engines:
        if engine.id == engine_id:
            engine.status = status  # type: ignore[assignment]
            engine.progress = progress
            if duration_ms is not None:
                engine.durationMs = duration_ms
            engine_score = engine.score
    store.recompute_scan_metrics(scan_id)
    scan = store.get_scan(scan_id)
    if scan:
        for engine in scan.engines:
            if engine.id == engine_id:
                engine_score = engine.score
    await store.publish(
        scan_id,
        {
            "type": "engine_progress",
            "scanId": scan_id,
            "engineId": engine_id,
            "status": status,
            "progress": progress,
            "score": engine_score,
        },
    )


async def _log(store: ScanStore, scan_id: str, tone: str, text: str) -> None:
    line = text if text.startswith(">") else f"> {text}"
    await store.publish(scan_id, {"type": "log", "tone": tone, "text": line})


def _joined_repo_text(repo: RepoProbe | None) -> str:
    if not repo:
        return ""
    return "\n".join(f"{f.path}\n{f.content}" for f in repo.inspected_files)


def _file_containing(repo: RepoProbe | None, needle: str) -> RepoFile | None:
    if not repo:
        return None
    for item in repo.inspected_files:
        if needle.lower() in item.content.lower() or needle.lower() in item.path.lower():
            return item
    return None


def _has_path(repo: RepoProbe | None, fragment: str) -> bool:
    if not repo:
        return False
    return any(fragment.lower() in path.lower() for path in repo.file_paths)


async def run_live_audit(store: ScanStore, scan_id: str) -> None:
    scan = store.get_scan(scan_id)
    if not scan:
        return

    started = time.monotonic()
    scan.status = "running"
    await store.publish(scan_id, {"type": "scan_started", "scanId": scan_id})
    await _log(store, scan_id, "outline", f"Connecting to {scan.websiteUrl or scan.repoUrl}...")

    live: LiveSiteProbe | None = None
    repo: RepoProbe | None = None

    async with httpx.AsyncClient(
        timeout=settings.http_timeout_seconds,
        follow_redirects=True,
    ) as client:
        if scan.websiteUrl:
            live = await probe_live_site(client, scan.websiteUrl)
        if scan.repoUrl:
            repo = await probe_github_repo(client, scan.repoUrl)

        await _log(
            store,
            scan_id,
            "surface",
            "Fetching live HTML, response headers, and source tree...",
        )

        # 1. UI
        await _set_engine(store, scan_id, "ui", "running", 20)
        t0 = time.monotonic()
        if live is None:
            store.add_finding(
                scan_id,
                _finding(
                    scan_id,
                    "ui",
                    "info",
                    "No live URL provided for UI checks",
                    "This scan did not include a public website URL, so viewport and render checks were skipped.",
                    "Mobile layout and HTML issues cannot be verified without a deployment.",
                    "Paste a public Vercel/Netlify URL next to the GitHub repo and re-run the audit.",
                    FindingEvidence(requestMethod="GET"),
                ),
            )
        elif live.error:
            store.add_finding(
                scan_id,
                _finding(
                    scan_id,
                    "ui",
                    "info",
                    "Target website unreachable during HTTP check",
                    f"Could not fetch {scan.websiteUrl}: {live.error}",
                    "Live HTML and header checks could not be evaluated.",
                    "Verify the deployment URL is publicly reachable.",
                    FindingEvidence(url=scan.websiteUrl, requestMethod="GET"),
                    confidence=100,
                ),
            )
        else:
            if not live.viewport_meta:
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "ui",
                        "medium",
                        "Missing responsive viewport meta tag",
                        "The HTML document did not include a meta viewport tag.",
                        "Mobile browsers may render the page zoomed out at desktop width.",
                        'Add <meta name="viewport" content="width=device-width, initial-scale=1" /> in your root layout.',
                        FindingEvidence(url=live.url, requestMethod="GET"),
                        fix_patch='+ <meta name="viewport" content="width=device-width, initial-scale=1" />',
                        confidence=95,
                    ),
                )
            if live.h1_count == 0:
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "ui",
                        "low",
                        "No H1 heading on the homepage",
                        "The fetched HTML does not contain an H1, which hurts both accessibility and SEO.",
                        "Screen readers and search engines lack a primary page heading.",
                        "Add a single H1 that names the product on the landing page.",
                        FindingEvidence(url=live.url, requestMethod="GET", snippet=live.html_excerpt[:240]),
                    ),
                )
            if live.title.lower() in ("", "create next app"):
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "ui",
                        "medium",
                        "Default or missing document title",
                        f'The live page title is "{live.title or "(empty)"}".',
                        "Users and crawlers cannot tell what the app is from the tab title.",
                        "Set a unique title in app/layout.tsx metadata instead of the Next.js default.",
                        FindingEvidence(
                            url=live.url,
                            filePath="app/layout.tsx",
                            snippet=f"<title>{live.title}</title>",
                            requestMethod="GET",
                        ),
                    ),
                )
        await _set_engine(store, scan_id, "ui", "completed", 100, int((time.monotonic() - t0) * 1000))
        await _log(store, scan_id, "primary", "Frontend check complete")

        # 2. Backend
        await _set_engine(store, scan_id, "backend", "running", 30)
        t1 = time.monotonic()
        if live and not live.error:
            if live.status >= 500:
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "backend",
                        "high",
                        f"Target returned HTTP {live.status}",
                        f"GET {live.url} responded with server error status {live.status}.",
                        "Visitors hitting the root URL see a server failure.",
                        "Inspect server logs and health checks for the failing route.",
                        FindingEvidence(url=live.url, requestMethod="GET"),
                        confidence=100,
                    ),
                )
            powered_by = live.headers.get("x-powered-by")
            if powered_by:
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "backend",
                        "low",
                        "Framework version exposed via X-Powered-By",
                        f"Response includes X-Powered-By: {powered_by}.",
                        "Exposes backend runtime details to automated scanners.",
                        "Set poweredByHeader: false in next.config.ts (or strip the header at the proxy).",
                        FindingEvidence(
                            url=live.url,
                            requestMethod="GET",
                            snippet=f"X-Powered-By: {powered_by}",
                        ),
                        cwe="CWE-200",
                        confidence=98,
                    ),
                )
        api_file = None
        if repo:
            for item in repo.inspected_files:
                if "/api/" in item.path.replace("\\", "/"):
                    api_file = item
                    break
        if api_file:
            lowered = api_file.content.lower()
            auth_hints = ("auth", "getsession", "getuser", "bearer", "supabase.auth", "requireuser")
            mutating = any(token in lowered for token in ("export async function post", "export async function put", "export async function delete", "req.method"))
            if mutating and not any(hint in lowered for hint in auth_hints):
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "backend",
                        "high",
                        "API route may be missing authentication",
                        f"{api_file.path} looks like a mutating handler without an auth check in the inspected excerpt.",
                        "Anyone who can reach this URL may create or change data.",
                        "Require a session or signed token before handling POST/PUT/DELETE.",
                        FindingEvidence(
                            filePath=api_file.path,
                            snippet=api_file.content.splitlines()[0][:200] if api_file.content else api_file.path,
                            requestMethod="GET",
                        ),
                        cwe="CWE-306",
                    ),
                )
        if live and live.status == 0:
            store.add_finding(
                scan_id,
                _finding(
                    scan_id,
                    "backend",
                    "info",
                    "Backend HTTP status could not be measured",
                    "The live origin was unreachable, so API status checks were skipped.",
                    "Runtime 5xx and header disclosure checks need a public URL.",
                    "Confirm DNS and that the deployment is not firewalled.",
                    FindingEvidence(url=scan.websiteUrl or None, requestMethod="GET"),
                ),
            )
        await _set_engine(store, scan_id, "backend", "completed", 100, int((time.monotonic() - t1) * 1000) + 15)
        await _log(store, scan_id, "warning", "Backend probe finished")

        # 3. Database
        await _set_engine(store, scan_id, "database", "running", 35)
        t2 = time.monotonic()
        if repo is None:
            store.add_finding(
                scan_id,
                _finding(
                    scan_id,
                    "database",
                    "info",
                    "No GitHub repository linked for schema checks",
                    "Database, RLS, and migration review needs source files.",
                    "Without the repo, Vibelytics cannot see Prisma/Supabase policies.",
                    "Add a public github.com/owner/repo URL and re-run.",
                    FindingEvidence(requestMethod="GET"),
                ),
            )
        elif repo.error:
            store.add_finding(
                scan_id,
                _finding(
                    scan_id,
                    "database",
                    "info",
                    "GitHub repository not publicly accessible",
                    repo.error,
                    "Static schema, migration, and RLS checks require a public repo or token.",
                    "Make the repository public or connect a GitHub token later.",
                    FindingEvidence(url=scan.repoUrl, requestMethod="GET"),
                    confidence=100,
                ),
            )
        else:
            sql_file = next(
                (f for f in repo.inspected_files if f.path.endswith(".sql") or f.path.endswith(".prisma")),
                None,
            )
            blob = _joined_repo_text(repo)
            has_supabase = "supabase" in blob.lower() or _has_path(repo, "supabase")
            has_prisma = "prisma" in blob.lower() or _has_path(repo, "prisma")
            rls_enabled = "enable row level security" in blob.lower() or "enable row_level_security" in blob.lower()
            rls_policy = "create policy" in blob.lower() or "create policy" in blob.lower()
            if has_supabase and rls_enabled and not rls_policy:
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "database",
                        "critical",
                        "RLS enabled without policies",
                        "A migration turns on Row Level Security but no CREATE POLICY statements were found in inspected SQL.",
                        "With RLS on and no policies, clients using the anon key often see empty tables — or worse, overly open grants nearby.",
                        "Add explicit CREATE POLICY statements for each table before going live.",
                        FindingEvidence(
                            filePath=sql_file.path if sql_file else "supabase/",
                            snippet="ENABLE ROW LEVEL SECURITY",
                            url=scan.repoUrl,
                        ),
                        cwe="CWE-284",
                    ),
                )
            elif has_supabase and not rls_enabled:
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "database",
                        "high",
                        "Supabase tables may be missing Row-Level Security",
                        "Supabase usage was detected but ENABLE ROW LEVEL SECURITY was not found in inspected SQL.",
                        "Vibe-coded apps often leave tables readable with the anon key.",
                        "Enable RLS on every public schema table and add policies that check auth.uid().",
                        FindingEvidence(
                            filePath=sql_file.path if sql_file else "supabase/",
                            url=scan.repoUrl,
                            snippet="supabase",
                        ),
                        cwe="CWE-284",
                    ),
                )
            elif has_prisma and "@@map" not in blob:
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "database",
                        "info",
                        "Prisma schema present — review tenant isolation",
                        "A Prisma schema was inspected. No automatic RLS equivalent exists in Prisma.",
                        "Multi-tenant vibe apps often forget a tenantId filter on queries.",
                        "Add tenant_id (or user id) predicates in every query that returns user data.",
                        FindingEvidence(
                            filePath=next((f.path for f in repo.inspected_files if "prisma" in f.path), "prisma/schema.prisma"),
                            url=scan.repoUrl,
                        ),
                    ),
                )
            elif not has_supabase and not has_prisma:
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "database",
                        "info",
                        "No schema files found in sampled paths",
                        "Inspected files did not include Prisma, Drizzle, or Supabase SQL.",
                        "Database findings are limited until migrations live in the repo.",
                        "Commit schema files (prisma/schema.prisma or supabase/migrations) so they can be audited.",
                        FindingEvidence(url=scan.repoUrl, requestMethod="GET"),
                    ),
                )
        await _set_engine(store, scan_id, "database", "completed", 100, int((time.monotonic() - t2) * 1000) + 20)
        await _log(store, scan_id, "error", "Database engine finished")

        # 4. Security
        await _set_engine(store, scan_id, "security", "running", 40)
        t3 = time.monotonic()
        if scan.websiteUrl and scan.websiteUrl.startswith("http://"):
            store.add_finding(
                scan_id,
                _finding(
                    scan_id,
                    "security",
                    "high",
                    "Deployment URL uses unencrypted HTTP",
                    f"{scan.websiteUrl} is configured with http:// instead of https://.",
                    "Traffic and session cookies can be intercepted in transit.",
                    "Serve the application exclusively over HTTPS with HSTS enabled.",
                    FindingEvidence(url=scan.websiteUrl, requestMethod="GET"),
                    cwe="CWE-319",
                    confidence=100,
                ),
            )
        if live and not live.error:
            headers = live.headers
            if "content-security-policy" not in headers:
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "security",
                        "medium",
                        "Missing Content-Security-Policy header",
                        "The HTTP response does not include a Content-Security-Policy header.",
                        "Increases exposure to XSS and unauthorized script injection.",
                        "Configure a strict CSP in next.config.ts headers or your edge proxy.",
                        FindingEvidence(url=live.url, requestMethod="GET"),
                        cwe="CWE-693",
                        confidence=96,
                    ),
                )
            if "x-content-type-options" not in headers:
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "security",
                        "low",
                        "Missing X-Content-Type-Options: nosniff",
                        "The HTTP response omits X-Content-Type-Options.",
                        "Browsers may MIME-sniff responses away from the declared Content-Type.",
                        "Set X-Content-Type-Options: nosniff on all HTTP responses.",
                        FindingEvidence(url=live.url, requestMethod="GET"),
                        cwe="CWE-16",
                        confidence=96,
                    ),
                )
            if headers.get("access-control-allow-origin") == "*":
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "security",
                        "medium",
                        "Wildcard Access-Control-Allow-Origin: *",
                        "The response allows cross-origin reads from any origin (*).",
                        "If this endpoint returns user data, any third-party site can read it.",
                        "Restrict Access-Control-Allow-Origin to trusted application origins.",
                        FindingEvidence(
                            url=live.url,
                            requestMethod="GET",
                            snippet="Access-Control-Allow-Origin: *",
                        ),
                        cwe="CWE-942",
                        confidence=95,
                    ),
                )
            for hit in live.secret_hits:
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "security",
                        "critical",
                        "Possible secret pattern in public HTML",
                        f"Live HTML matched: {hit}.",
                        "Secrets in HTML or client bundles can be copied by any visitor.",
                        "Move privileged keys to server-only env vars without a NEXT_PUBLIC_ prefix.",
                        FindingEvidence(url=live.url, requestMethod="GET", snippet=hit),
                        cwe="CWE-798",
                        confidence=88,
                    ),
                )
        if repo:
            for item in repo.inspected_files:
                if "NEXT_PUBLIC_" in item.content and (
                    "SERVICE" in item.content.upper() or "SECRET" in item.content.upper()
                ):
                    store.add_finding(
                        scan_id,
                        _finding(
                            scan_id,
                            "security",
                            "critical",
                            "Privileged key may ship to the browser",
                            f"{item.path} references a NEXT_PUBLIC_ variable that looks like a service or secret key.",
                            "Anything prefixed NEXT_PUBLIC_ is inlined into the client bundle.",
                            "Use the anon/public key in the browser and keep service role keys on the server only.",
                            FindingEvidence(filePath=item.path, url=scan.repoUrl, snippet="NEXT_PUBLIC_"),
                            cwe="CWE-798",
                            confidence=92,
                            prompt=(
                                f'In {item.path}, stop using any NEXT_PUBLIC_ service/secret key. '
                                "Use the public anon key on the client and move privileged calls to a server route."
                            ),
                            fix_patch=(
                                "- const key = process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE;\n"
                                "+ const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;"
                            ),
                        ),
                    )
                    break
        await _set_engine(store, scan_id, "security", "completed", 100, int((time.monotonic() - t3) * 1000) + 15)
        await _log(store, scan_id, "error", "Security engine finished")

        # 5. SEO ranking readiness
        await _set_engine(store, scan_id, "seo", "running", 45)
        t4 = time.monotonic()
        indexability = 100
        metadata_score = 100
        content_score = 100
        cwv_score = 100

        if live is None or live.error:
            store.add_finding(
                scan_id,
                _finding(
                    scan_id,
                    "seo",
                    "info",
                    "SEO crawl skipped — live URL missing or unreachable",
                    "Ranking readiness is measured from rendered HTML, robots.txt, and sitemap.xml.",
                    "Without a public page, Googlebot-style checks cannot run.",
                    "Provide a publicly deployed URL and re-run the audit.",
                    FindingEvidence(url=scan.websiteUrl or None, requestMethod="GET"),
                ),
            )
            indexability = 40
            metadata_score = 40
            content_score = 40
            cwv_score = 40
        else:
            noindex = "noindex" in (live.robots_meta or "").lower() or "noindex" in live.headers.get(
                "x-robots-tag", ""
            ).lower()
            if noindex:
                indexability -= 40
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "seo",
                        "high",
                        "Production page is marked noindex",
                        "A robots meta tag or X-Robots-Tag tells crawlers not to index this URL.",
                        "Search engines will skip the site even if everything else looks fine.",
                        "Remove noindex from production. Keep it only on preview deployments.",
                        FindingEvidence(
                            url=live.url,
                            requestMethod="GET",
                            snippet=live.robots_meta or live.headers.get("x-robots-tag", "noindex"),
                        ),
                    ),
                )
            if not live.has_robots_txt:
                indexability -= 15
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "seo",
                        "low",
                        "robots.txt not found",
                        f"{live.host}/robots.txt was missing or empty.",
                        "Crawlers have no crawl map and may waste budget on junk routes.",
                        "Add app/robots.ts in Next.js (or a static robots.txt) that allows indexing.",
                        FindingEvidence(url=f"{httpx.URL(live.url).scheme}://{live.host}/robots.txt"),
                    ),
                )
            if not live.has_sitemap_xml:
                indexability -= 20
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "seo",
                        "medium",
                        "sitemap.xml not found",
                        "No XML sitemap was found at /sitemap.xml.",
                        "New vibe-coded sites often never get discovered beyond the homepage.",
                        "Add app/sitemap.ts so Next.js emits a sitemap of canonical routes.",
                        FindingEvidence(url=f"{httpx.URL(live.url).scheme}://{live.host}/sitemap.xml"),
                    ),
                )
            title = live.title.strip()
            if not title or title.lower() == "create next app":
                metadata_score -= 35
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "seo",
                        "high",
                        "Missing unique SEO title",
                        "Title is empty or still the Create Next App default.",
                        "Google uses the title as the primary SERP headline.",
                        "Export metadata.title from layout.tsx / generateMetadata with a unique 15–60 character name.",
                        FindingEvidence(url=live.url, filePath="app/layout.tsx", snippet=title or "(empty title)"),
                    ),
                )
            elif not (15 <= len(title) <= 60):
                metadata_score -= 10
            desc = live.meta_description.strip()
            if not desc:
                metadata_score -= 20
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "seo",
                        "medium",
                        "Missing meta description",
                        "No meta description was found on the homepage.",
                        "Search snippets fall back to random body text.",
                        "Add metadata.description (70–160 characters) in your root layout.",
                        FindingEvidence(url=live.url, requestMethod="GET"),
                    ),
                )
            if not live.og_title or not live.og_image:
                metadata_score -= 15
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "seo",
                        "low",
                        "Incomplete Open Graph tags",
                        "og:title or og:image is missing, so social previews will look blank.",
                        "Links shared in Discord/Twitter/iMessage will not show a rich card.",
                        "Set openGraph title, description, and image in Next.js metadata.",
                        FindingEvidence(url=live.url, requestMethod="GET"),
                    ),
                )
            if live.h1_count != 1:
                content_score -= 15
            if not live.json_ld:
                content_score -= 10
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "seo",
                        "info",
                        "No JSON-LD structured data",
                        "The homepage HTML has no application/ld+json block.",
                        "Rich results (sitename, software app) need structured data.",
                        "Add Organization / WebSite JSON-LD in the root layout.",
                        FindingEvidence(url=live.url, requestMethod="GET"),
                    ),
                )
            if live.latency_ms > 2500:
                cwv_score -= 25
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "seo",
                        "medium",
                        "Slow first HTML response",
                        f"Time to first HTML was about {live.latency_ms} ms (over the 2.5s LCP-style budget).",
                        "Slow TTFB drags Core Web Vitals and ranking readiness.",
                        "Reduce server work on the homepage and cache the HTML at the edge.",
                        FindingEvidence(url=live.url, requestMethod="GET", snippet=f"latencyMs={live.latency_ms}"),
                    ),
                )
            elif live.latency_ms > 800:
                cwv_score -= 8

        if repo and not repo.error:
            if not _has_path(repo, "sitemap"):
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "seo",
                        "low",
                        "Repo is missing sitemap.ts",
                        "No app/sitemap.ts (or sitemap.xml) showed up in the GitHub tree sample.",
                        "Vibe-coded Next apps often skip the sitemap file entirely.",
                        "Add app/sitemap.ts exporting canonical URLs for each public route.",
                        FindingEvidence(url=scan.repoUrl, filePath="app/sitemap.ts"),
                    ),
                )
            layout = next((f for f in repo.inspected_files if "layout." in f.path), None)
            if layout and "create next app" in layout.content.lower():
                store.add_finding(
                    scan_id,
                    _finding(
                        scan_id,
                        "seo",
                        "medium",
                        "layout.tsx still uses Create Next App metadata",
                        f"{layout.path} still contains the default Next.js title string.",
                        "Every route inherits a generic title that will not rank.",
                        "Replace metadata.title with your product name.",
                        FindingEvidence(filePath=layout.path, snippet="Create Next App", url=scan.repoUrl),
                    ),
                )

        indexability = max(0, min(100, indexability))
        metadata_score = max(0, min(100, metadata_score))
        content_score = max(0, min(100, content_score))
        cwv_score = max(0, min(100, cwv_score))
        seo_readiness = round(
            0.25 * indexability + 0.30 * metadata_score + 0.20 * content_score + 0.25 * cwv_score
        )
        scan_row = store.get_scan(scan_id)
        if scan_row:
            scan_row.seoReadiness = seo_readiness

        await _set_engine(store, scan_id, "seo", "completed", 100, int((time.monotonic() - t4) * 1000) + 15)
        await _log(store, scan_id, "primary", f"SEO ranking readiness {seo_readiness}/100")

    finished = store.get_scan(scan_id)
    if finished:
        finished.status = "completed"
        finished.completedAt = utc_now_iso()
        finished.durationSeconds = max(1, int(time.monotonic() - started))
        store.recompute_scan_metrics(scan_id)
        if finished.seoReadiness:
            # Keep crawl formula if it is more specific than penalty-only SEO score.
            for engine in finished.engines:
                if engine.id == "seo":
                    engine.score = min(engine.score, finished.seoReadiness)
            store.recompute_scan_metrics(scan_id)
            finished.healthScore = round(sum(e.score for e in finished.engines) / len(finished.engines))
            finished.seoReadiness = next(e.score for e in finished.engines if e.id == "seo")

    await _log(store, scan_id, "primary", "Audit complete — findings ready to review")
    await store.publish(scan_id, {"type": "scan_completed", "scanId": scan_id})
