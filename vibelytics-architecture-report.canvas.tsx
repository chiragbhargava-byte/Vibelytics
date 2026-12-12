import {
  Callout,
  Card,
  CardBody,
  CardHeader,
  Divider,
  Grid,
  H1,
  H2,
  H3,
  Pill,
  Row,
  Stack,
  Stat,
  Table,
  Text,
  computeDAGLayout,
  useHostTheme,
} from "cursor/canvas";

const FLOW = computeDAGLayout({
  direction: "horizontal",
  nodeWidth: 132,
  nodeHeight: 36,
  rankGap: 56,
  nodeGap: 18,
  padding: 8,
  nodes: [
    { id: "inputs" },
    { id: "next" },
    { id: "mode" },
    { id: "demo" },
    { id: "api" },
    { id: "store" },
    { id: "engines" },
    { id: "report" },
  ],
  edges: [
    { from: "inputs", to: "next" },
    { from: "next", to: "mode" },
    { from: "mode", to: "demo" },
    { from: "mode", to: "api" },
    { from: "api", to: "store" },
    { from: "store", to: "engines" },
    { from: "engines", to: "report" },
    { from: "demo", to: "report" },
  ],
});

const NODE_LABELS: Record<string, string> = {
  inputs: "Repo + live URL",
  next: "Next.js UI",
  mode: "API base URL?",
  demo: "Demo fixtures",
  api: "FastAPI /api/v1",
  store: "In-memory store",
  engines: "5 audit engines",
  report: "Dashboard / results",
};

export default function VibelyticsArchitectureReport() {
  const theme = useHostTheme();

  return (
    <Stack gap={24}>
      <Stack gap={8}>
        <H1>Vibelytics architecture</H1>
        <Text tone="secondary">
          Dual-input auditor for vibe-coded apps: GitHub source plus a public
          deployment URL, scored by UI, backend, database, security, and SEO
          ranking engines.
        </Text>
        <Row gap={8} wrap>
          <Pill active>Hackathon product</Pill>
          <Pill>Next.js 16 App Router</Pill>
          <Pill>FastAPI workers</Pill>
          <Pill>Shared TypeScript / Pydantic contracts</Pill>
        </Row>
      </Stack>

      <Callout tone="warning" title="Two runtimes, one UI">
        Without NEXT_PUBLIC_API_BASE_URL the frontend stays on labeled demo
        data and a simulated /scan timer. With the env var set, POST
        /api/v1/scans queues a real HTTP + GitHub metadata audit in
        backend/app/scanner.py. ScanProgressView still animates locally and is
        not yet wired to the SSE stream.
      </Callout>

      <Grid columns={4} gap={12}>
        <Stat value="5" label="Analysis engines" />
        <Stat value="2" label="Required inputs" />
        <Stat value="6" label="REST + SSE routes" tone="info" />
        <Stat value="RAM" label="Scan persistence today" tone="warning" />
      </Grid>

      <Stack gap={8}>
        <H2>Request path</H2>
        <Text tone="secondary">
          Source: current repo (Next.js client, FastAPI main.py, ScanStore).
          Horizontal flow of a single audit.
        </Text>
        <svg
          width="100%"
          viewBox={`0 0 ${FLOW.width} ${FLOW.height}`}
          role="img"
          aria-label="Audit request path from repo and URL inputs to the results report"
        >
          {FLOW.edges.map((edge) => (
            <line
              key={`${edge.from}-${edge.to}`}
              x1={edge.sourceX}
              y1={edge.sourceY}
              x2={edge.targetX}
              y2={edge.targetY}
              stroke={theme.stroke.secondary}
              strokeWidth={1}
            />
          ))}
          {FLOW.nodes.map((node) => (
            <g key={node.id}>
              <rect
                x={node.x}
                y={node.y}
                width={132}
                height={36}
                rx={4}
                fill={
                  node.id === "engines" || node.id === "report"
                    ? theme.fill.tertiary
                    : theme.bg.elevated
                }
                stroke={theme.stroke.primary}
              />
              <text
                x={node.x + 66}
                y={node.y + 22}
                textAnchor="middle"
                fill={theme.text.primary}
                fontSize={11}
              >
                {NODE_LABELS[node.id]}
              </text>
            </g>
          ))}
        </svg>
      </Stack>

      <Stack gap={8}>
        <H2>How a scan is supposed to work</H2>
        <Grid columns={2} gap={16}>
          <Card>
            <CardHeader>User journey</CardHeader>
            <CardBody>
              <Stack gap={8}>
                <Text>
                  Landing or dashboard collects a GitHub repo (owner/repo or
                  full URL) and a public website URL. Validation lives in
                  src/lib/validation.ts.
                </Text>
                <Text>
                  createAuditScan posts to FastAPI when configured, then
                  navigates to /scan?repo=&url=&mode=&scanId=.
                </Text>
                <Text>
                  /results loads findings by scanId from GET
                  /api/v1/scans/{"{id}"} or falls back to DEMO_FINDINGS.
                </Text>
              </Stack>
            </CardBody>
          </Card>
          <Card>
            <CardHeader>Orchestration</CardHeader>
            <CardBody>
              <Stack gap={8}>
                <Text>
                  FastAPI validates github.com URLs, creates a queued
                  ScanRecord, and BackgroundTasks.run_live_audit.
                </Text>
                <Text>
                  Engines run sequentially: ui, backend, database, security,
                  seo. Each publishes engine_progress over SSE; completion
                  publishes scan_completed.
                </Text>
                <Text>
                  ScanStore recomputes severity counts, per-engine scores, and
                  overall healthScore after every finding.
                </Text>
              </Stack>
            </CardBody>
          </Card>
        </Grid>
      </Stack>

      <Stack gap={8}>
        <H2>Five engines — observed today vs target for vibe-coded sites</H2>
        <Text tone="secondary">
          Live scanner never invents CVEs or Google positions. It only records
          HTTP/GitHub facts. Product copy already describes the deeper
          static+runtime checks listed as Target. SEO is a new fifth engine
          (not in the TypeScript union yet).
        </Text>
        <Table
          headers={["Engine", "Live checks today", "Target checks", "Evidence"]}
          columnAlign={["left", "left", "left", "left"]}
          rows={[
            [
              "UI & Accessibility",
              "GET deployment URL; flag missing viewport meta; info finding if unreachable",
              "Headless crawl of key routes; CLS/layout; contrast; keyboard focus; missing titles/alt; hydration errors",
              "URL + HTML snippet; later screenshot + selector",
            ],
            [
              "Backend & APIs",
              "HTTP 5xx on root; X-Powered-By disclosure",
              "Map Next.js/FastAPI routes from repo; missing auth on mutating handlers; unsigned webhooks; verbose 500 bodies; no rate-limit hints",
              "filePath + lineRange + HTTP method/url",
            ],
            [
              "Database & Schema",
              "Public GitHub API 404 / unreachable only",
              "Parse supabase/prisma/drizzle migrations; RLS enabled without policies; missing tenant_id predicates; unindexed foreign keys",
              "migration path + SQL snippet",
            ],
            [
              "Security & Secrets",
              "http:// URL; missing CSP; missing nosniff; ACAO *",
              "Repo secret patterns (NEXT_PUBLIC_ service keys); cookie flags; HSTS; client-bundle env leaks; overly open CORS on API routes",
              "header snippet or client file line",
            ],
            [
              "SEO & Ranking",
              "Not implemented (engine id missing from contracts)",
              "On-page crawl + Next.js metadata static pass + ranking readiness score 0–100. Optional Search Console positions if the owner connects GSC.",
              "HTML head snippet, robots/sitemap URL, metadata.tsx path, LCP ms",
            ],
          ]}
          rowTone={["info", "warning", "danger", "warning", "info"]}
          striped
        />
      </Stack>

      <Stack gap={8}>
        <H2>Target pipeline for a real vibe-coded app</H2>
        <Grid columns="1.2fr 1fr" gap={16}>
          <Stack gap={10}>
            <H3>1. Acquire artifacts</H3>
            <Text>
              Shallow-clone or GitHub Contents API for the branch. Fetch the
              live origin (and optionally /sitemap.xml) with a bounded
              timeout. Never require DB credentials from the user.
            </Text>
            <H3>2. Static pass (repo)</H3>
            <Text>
              Pattern and AST rules on route handlers, env usage, SQL
              migrations, and client bundles. This is the main signal for
              vibe-coded apps: secrets in NEXT_PUBLIC_*, webhooks without
              signature checks, RLS without policies.
            </Text>
            <H3>3. Dynamic pass (URL)</H3>
            <Text>
              Passive HTTP inspection plus a headless browser for UI and SEO.
              Stay read-only: GET/HEAD, no credential stuffing, no payload
              injection against third-party sites.
            </Text>
            <H3>4. SEO ranking pass</H3>
            <Text>
              Crawl rendered HTML and /robots.txt /sitemap.xml. Score
              indexability, metadata, headings, OG tags, JSON-LD, and Core Web
              Vitals. Emit seoReadiness 0–100. Do not scrape Google SERPs.
            </Text>
            <H3>5. Correlate and score</H3>
            <Text>
              Merge findings into AuditFinding records. Weight by severity,
              attach CWE when known, emit suggestedFix / optional fixPatch.
            </Text>
          </Stack>
          <Card>
            <CardHeader trailing={<Pill size="sm">store.py</Pill>}>
              Health score
            </CardHeader>
            <CardBody>
              <Stack gap={8}>
                <Text>
                  Each engine starts at 100. Penalties: critical 25, high 15,
                  medium 8, low 3, info 0. Engine score is max(0, 100 −
                  penalties). Scan healthScore is the mean of all five engine
                  scores. SEO also stores seoReadiness separately so ranking
                  health is not mixed with security CVEs.
                </Text>
                <Divider />
                <Text tone="secondary">
                  Dashboard KPIs (total scans, critical+high, engine averages)
                  are derived from in-memory scans. Process restart wipes
                  history.
                </Text>
              </Stack>
            </CardBody>
          </Card>
        </Grid>
      </Stack>

      <Stack gap={8}>
        <H2>API surface (FastAPI)</H2>
        <Table
          headers={["Method", "Path", "Role"]}
          rows={[
            ["GET", "/api/v1/health", "Liveness; mode=live-http-audit"],
            ["GET", "/api/v1/dashboard", "Aggregated KPIs + top findings"],
            ["GET", "/api/v1/scans", "Scan list, newest first"],
            ["POST", "/api/v1/scans", "Queue audit; github.com repo required"],
            ["GET", "/api/v1/scans/{id}", "Scan record + findings"],
            [
              "GET",
              "/api/v1/scans/{id}/stream",
              "SSE: snapshot, engine_progress, scan_completed",
            ],
          ]}
          striped
        />
        <Text tone="secondary">
          Shared shape: ScanRecord, AuditFinding, DashboardSummary in
          src/types/audit.ts and backend/app/schemas.py (camelCase fields).
        </Text>
      </Stack>

      <Stack gap={8}>
        <H2>Frontend map</H2>
        <Table
          headers={["Route", "Job", "Data source"]}
          rows={[
            ["/", "Pair repo + URL; engine marketing", "Form → createAuditScan"],
            [
              "/dashboard",
              "KPIs, engine health, recent scans, launch form",
              "getDashboardSummary()",
            ],
            [
              "/scan",
              "Five engine timelines; pause/replay in demo",
              "Query params; timer (SSE client exists unused)",
            ],
            [
              "/results",
              "Severity filters, finding drawer, copy patch",
              "getScanDetail(scanId) or DEMO_FINDINGS",
            ],
          ]}
        />
      </Stack>

      <Stack gap={8}>
        <H2>Hackathon gap list (to make it actually test sites)</H2>
        <Table
          headers={["Priority", "Gap", "Why it matters"]}
          rowTone={["danger", "danger", "warning", "warning", "warning", "info"]}
          rows={[
            [
              "P0",
              "Clone public repo and scan files",
              "Database + backend + secret findings need source, not GitHub 404 metadata",
            ],
            [
              "P0",
              "Wire /scan to SSE + scanId",
              "Progress UI currently fakes completion even after a live POST",
            ],
            [
              "P1",
              "Playwright UI + SEO crawl on the live URL",
              "Landing promises CLS/contrast/focus; SEO needs rendered title, headings, LCP",
            ],
            [
              "P1",
              "Add seo to AnalysisEngineId + ScanStore",
              "Types, FastAPI schemas, default_engines, dashboard averages, results filters",
            ],
            [
              "P1",
              "Persist scans (SQLite is enough)",
              "In-memory ScanStore loses dashboard history on restart",
            ],
            [
              "P2",
              "GitHub token for private repos",
              "Most hackathon teams push private vibe-coded apps",
            ],
          ]}
        />
      </Stack>

      <Stack gap={8}>
        <H2>SEO ranking engine (planned)</H2>
        <Text tone="secondary">
          Vibe-coded sites usually ship default Next.js titles, missing OG
          tags, client-only pages with empty SSR HTML, and no sitemap. The
          engine scores ranking readiness of the submitted URL, not a live
          Google position (scraping SERPs is unstable and against typical
          search ToS).
        </Text>
        <Grid columns={3} gap={12}>
          <Stat value="0–100" label="SEO readiness score" tone="info" />
          <Stat value="4" label="Scoring pillars" />
          <Stat value="GSC" label="Optional real rank source" />
        </Grid>
        <Table
          headers={["Pillar", "Weight", "What the crawler measures", "Typical vibe-code failure"]}
          rows={[
            [
              "Indexability",
              "25%",
              "HTTPS, no noindex/x-robots-tag, robots.txt allows crawl, sitemap.xml present and lists canonical URLs",
              "Preview deploys with X-Robots-Tag: noindex left on production",
            ],
            [
              "On-page metadata",
              "30%",
              "Unique title 15–60 chars, meta description 70–160, one H1, heading order, canonical, lang, OG/Twitter",
              "layout.tsx still says Create Next App; every route shares one title",
            ],
            [
              "Content & structure",
              "20%",
              "Thin text on primary routes, duplicate H1s, images without alt, JSON-LD Organization/WebSite/SoftwareApplication",
              "Hero-only landing, AI lorem, no structured data",
            ],
            [
              "Performance / CWV",
              "25%",
              "LCP, CLS, INP from headless load; mobile viewport; compressed assets; render-blocking JS",
              "Unoptimized next/image skipped; huge client bundles",
            ],
          ]}
          striped
        />
        <H3>How ranking is produced</H3>
        <Table
          headers={["Signal", "How it is obtained", "Shown in report as"]}
          rows={[
            [
              "SEO readiness",
              "Weighted pillar score from crawl + repo metadata.tsx / generateMetadata",
              "Engine score + findings (missing title, no sitemap, empty SSR)",
            ],
            [
              "Keyword fit (optional)",
              "User types a target query; page copy is compared for title/H1/body overlap",
              "Relevance 0–100, not a Google rank integer",
            ],
            [
              "Actual SERP rank (optional)",
              "Google Search Console API for sites the user verified — impressions, CTR, position",
              "Average position last 28 days, only if GSC is connected",
            ],
          ]}
          rowTone={["success", "info", "warning"]}
        />
        <Card>
          <CardHeader>Repo + live URL together</CardHeader>
          <CardBody>
            <Stack gap={8}>
              <Text>
                Live URL: fetch rendered HTML (and optionally Playwright) for
                what Googlebot would see. Flag client-only pages whose first
                HTML has empty body or missing title.
              </Text>
              <Text>
                Repo: inspect app/layout.tsx, metadata export, robots.ts,
                sitemap.ts, and next.config redirects. Vibe-coded Next apps
                often omit these files entirely.
              </Text>
              <Text>
                Formula: seoReadiness = 0.25*indexability + 0.30*metadata +
                0.20*content + 0.25*cwv. Each pillar is 0–100 after rule
                penalties. Findings still use the same severity weights as
                other engines.
              </Text>
            </Stack>
          </CardBody>
        </Card>
      </Stack>

      <Callout tone="info" title="Safe testing posture">
        All engines should stay observational: headers, HTML, repository
        contents the user pointed at, and read-only schema files. Do not
        probe injection or brute-force auth against submitted third-party
        deployments.
      </Callout>

      <Text tone="tertiary">
        Contracts: src/types/audit.ts, backend/app/schemas.py. Live
        implementation: backend/app/scanner.py, store.py, main.py. Client
        switch: src/lib/api/client.ts.
      </Text>
    </Stack>
  );
}
