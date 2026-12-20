from __future__ import annotations

import re
from dataclasses import dataclass, field

import httpx

from app.safety import parse_github_repo_url, validate_public_http_url

MAX_HTML_CHARS = 80_000
MAX_FILE_CHARS = 8_000
MAX_REPO_FILES = 10

PRIORITY_FILES = [
    re.compile(r"^package\.json$", re.I),
    re.compile(r"^\.env\.example$", re.I),
    re.compile(r"^(src/)?app/layout\.(tsx|jsx|ts|js)$", re.I),
    re.compile(r"^(src/)?app/page\.(tsx|jsx|ts|js)$", re.I),
    re.compile(r"^(src/)?app/robots\.(ts|js)$", re.I),
    re.compile(r"^(src/)?app/sitemap\.(ts|js)$", re.I),
    re.compile(r"^(src/)?app/api/.+\.(ts|js)$", re.I),
    re.compile(r"^pages/api/.+\.(ts|js)$", re.I),
    re.compile(r"supabase/.*\.sql$", re.I),
    re.compile(r"prisma/schema\.prisma$", re.I),
    re.compile(r".*(drizzle|schema).*\.(ts|sql)$", re.I),
    re.compile(r"next\.config\.(ts|mjs|js)$", re.I),
]


@dataclass
class LiveSiteProbe:
    url: str
    host: str
    status: int
    latency_ms: int
    headers: dict[str, str]
    title: str
    meta_description: str
    og_title: str
    og_description: str
    og_image: str
    viewport_meta: str
    canonical: str
    robots_meta: str
    h1_count: int
    json_ld: bool
    html_excerpt: str
    has_robots_txt: bool
    has_sitemap_xml: bool
    secret_hits: list[str]
    error: str | None = None


@dataclass
class RepoFile:
    path: str
    content: str


@dataclass
class RepoProbe:
    normalized_url: str
    slug: str
    default_branch: str
    description: str
    language: str
    file_paths: list[str] = field(default_factory=list)
    inspected_files: list[RepoFile] = field(default_factory=list)
    error: str | None = None


def _meta(html: str, pattern: str) -> str:
    match = re.search(pattern, html, re.I)
    return match.group(1).strip() if match else ""


def _secret_hits(text: str) -> list[str]:
    patterns = [
        ("NEXT_PUBLIC_ service-role / secret key", r"NEXT_PUBLIC_[A-Z0-9_]*SERVICE[A-Z0-9_]*"),
        ("Stripe secret key pattern", r"\bsk_(live|test)_[A-Za-z0-9]{12,}\b"),
        ("Google API key pattern", r"\bAIza[0-9A-Za-z_-]{20,}\b"),
        ("GitHub PAT pattern", r"\bghp_[A-Za-z0-9]{20,}\b"),
        ("Supabase service role in client", r"SERVICE_ROLE"),
    ]
    hits: list[str] = []
    for label, pattern in patterns:
        if re.search(pattern, text, re.I) and label not in hits:
            hits.append(label)
    return hits


async def probe_live_site(client: httpx.AsyncClient, raw_url: str) -> LiveSiteProbe:
    url = validate_public_http_url(raw_url)
    try:
        response = await client.get(
            url,
            headers={"User-Agent": "VibelyticsScanner/1.0", "Accept": "text/html"},
        )
    except httpx.HTTPError as exc:
        parsed = httpx.URL(url)
        return LiveSiteProbe(
            url=url,
            host=parsed.host or url,
            status=0,
            latency_ms=0,
            headers={},
            title="",
            meta_description="",
            og_title="",
            og_description="",
            og_image="",
            viewport_meta="",
            canonical="",
            robots_meta="",
            h1_count=0,
            json_ld=False,
            html_excerpt="",
            has_robots_txt=False,
            has_sitemap_xml=False,
            secret_hits=[],
            error=str(exc),
        )

    html = response.text[:MAX_HTML_CHARS]
    html_l = html.lower()
    origin = str(response.url.copy_with(path="/", query=None, fragment=None)).rstrip("/")

    robots_ok = False
    sitemap_ok = False
    try:
        robots_res = await client.get(f"{origin}/robots.txt")
        robots_ok = robots_res.status_code < 400 and "user-agent" in robots_res.text.lower()
    except httpx.HTTPError:
        robots_ok = False
    try:
        sitemap_res = await client.get(f"{origin}/sitemap.xml")
        sitemap_ok = sitemap_res.status_code < 400 and "<urlset" in sitemap_res.text.lower()
    except httpx.HTTPError:
        sitemap_ok = False

    interesting = [
        "content-security-policy",
        "strict-transport-security",
        "x-frame-options",
        "x-content-type-options",
        "referrer-policy",
        "x-powered-by",
        "access-control-allow-origin",
        "x-robots-tag",
        "server",
        "cache-control",
    ]
    headers = {k: v for k, v in response.headers.items() if k.lower() in interesting}

    return LiveSiteProbe(
        url=str(response.url),
        host=response.url.host or url,
        status=response.status_code,
        latency_ms=int(response.elapsed.total_seconds() * 1000) if response.elapsed else 0,
        headers={k.lower(): v for k, v in headers.items()},
        title=_meta(html, r"<title[^>]*>([^<]+)</title>"),
        meta_description=_meta(html, r'<meta[^>]+name=["\']description["\'][^>]+content=["\']([^"\']*)["\']')
        or _meta(html, r'<meta[^>]+content=["\']([^"\']*)["\'][^>]+name=["\']description["\']'),
        og_title=_meta(html, r'<meta[^>]+property=["\']og:title["\'][^>]+content=["\']([^"\']*)["\']'),
        og_description=_meta(html, r'<meta[^>]+property=["\']og:description["\'][^>]+content=["\']([^"\']*)["\']'),
        og_image=_meta(html, r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']*)["\']'),
        viewport_meta=_meta(html, r'<meta[^>]+name=["\']viewport["\'][^>]+content=["\']([^"\']*)["\']'),
        canonical=_meta(html, r'<link[^>]+rel=["\']canonical["\'][^>]+href=["\']([^"\']*)["\']'),
        robots_meta=_meta(html, r'<meta[^>]+name=["\']robots["\'][^>]+content=["\']([^"\']*)["\']'),
        h1_count=len(re.findall(r"<h1[\s>]", html_l)),
        json_ld="application/ld+json" in html_l,
        html_excerpt=re.sub(r"\s+", " ", html)[:2500],
        has_robots_txt=robots_ok,
        has_sitemap_xml=sitemap_ok,
        secret_hits=_secret_hits(html),
        error=None,
    )


async def probe_github_repo(client: httpx.AsyncClient, raw_repo_url: str) -> RepoProbe:
    owner, repo, normalized = parse_github_repo_url(raw_repo_url)
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "VibelyticsScanner/1.0"}
    try:
        repo_res = await client.get(f"https://api.github.com/repos/{owner}/{repo}", headers=headers)
    except httpx.HTTPError as exc:
        return RepoProbe(
            normalized_url=normalized,
            slug=f"{owner}/{repo}",
            default_branch="main",
            description="",
            language="",
            error=str(exc),
        )

    if repo_res.status_code == 404:
        return RepoProbe(
            normalized_url=normalized,
            slug=f"{owner}/{repo}",
            default_branch="main",
            description="",
            language="",
            error="GitHub repository was not found or is private.",
        )
    if repo_res.status_code >= 400:
        return RepoProbe(
            normalized_url=normalized,
            slug=f"{owner}/{repo}",
            default_branch="main",
            description="",
            language="",
            error=f"GitHub API returned status {repo_res.status_code}.",
        )

    meta = repo_res.json()
    default_branch = meta.get("default_branch") or "main"
    tree_res = await client.get(
        f"https://api.github.com/repos/{owner}/{repo}/git/trees/{default_branch}?recursive=1",
        headers=headers,
    )
    all_files: list[str] = []
    if tree_res.status_code < 400:
        tree = tree_res.json().get("tree") or []
        all_files = [item["path"] for item in tree if item.get("type") == "blob"]

    selected: list[str] = []
    for pattern in PRIORITY_FILES:
        for path in all_files:
            if len(selected) >= MAX_REPO_FILES:
                break
            if pattern.search(path) and path not in selected:
                selected.append(path)

    inspected: list[RepoFile] = []
    for path in selected:
        raw = await client.get(
            f"https://raw.githubusercontent.com/{owner}/{repo}/{default_branch}/{path}"
        )
        if raw.status_code < 400:
            inspected.append(RepoFile(path=path, content=raw.text[:MAX_FILE_CHARS]))

    return RepoProbe(
        normalized_url=normalized,
        slug=f"{owner}/{repo}",
        default_branch=default_branch,
        description=meta.get("description") or "",
        language=meta.get("language") or "Unknown",
        file_paths=all_files[:80],
        inspected_files=inspected,
        error=None,
    )
