# Vibelytics architecture

Vibelytics audits a public website and its public GitHub repository, then turns the collected evidence into a plain-English report. The current product has a Next.js audit path used by the website and a separate FastAPI scanning service; these are not connected to each other yet.

## Current request flow

```mermaid
flowchart LR
  U[Browser] --> P[Next.js pages]
  P -->|Website URL + GitHub URL| A[POST /api/audit]
  A --> V[Validate both public targets]
  V --> H[Inspect website HTML and headers]
  V --> G[Inspect public GitHub repository]
  H --> E[Evidence payload]
  G --> E
  E --> M[Google Gemma via Google GenAI SDK]
  M --> R[Structured audit report]
  R --> L[Browser localStorage]
  L --> D[Results and issue detail pages]
```

Both inputs are required in the landing form and checked again by the API route. The website scan flow uses `POST /api/audit`; it does not send requests to the FastAPI service.

## Web application

| Route | Purpose |
| --- | --- |
| `/` | Collect the public website URL and public GitHub repository URL. |
| `/scan` | Show the scan progress and request the audit report. |
| `/results` | Show the active report and let the user filter findings or copy remediation. |
| `/issues/[id]` | Show evidence and remediation details for one finding. |
| `POST /api/audit` | Inspect both targets and request a structured Gemma report. |
| `POST /api/retest` | Repeat a read-only availability or GitHub-file check. |

The live scan screen animates its five-stage progress after the API request completes. It does not currently stream progress from the probes or model. The model selection is controlled by `GEMMA_MODEL`, defaulting to `gemma-4-26b-a4b-it`; transient overload errors can fall back to another hosted Gemma model.

### Evidence collection

- Website checks inspect response status, selected security headers, title and description metadata, Open Graph fields, viewport metadata, heading count, `robots.txt`, `sitemap.xml`, and common exposed-key patterns.
- GitHub checks use the public GitHub API, sample up to six relevant files, and limit each file excerpt to 7,500 characters.
- The model receives the collected evidence, not credentials. The report asks for beginner-friendly findings, evidence snippets, severity, scores, and suggested fixes.
- URL validation runs before website requests and after redirects. The scanner is intended for read-only checks of public targets.

## Report storage

The active report and up to six recent reports are stored in the user's browser `localStorage`. Reports are not synchronized between devices and are cleared if browser storage is removed. The website does not currently have user accounts or Supabase Auth.

## Separate FastAPI service

`backend/app/` contains an additional service with five rule-based engines: UI, backend, database, security, and SEO. It exposes health, dashboard, scan, scan-detail, and SSE endpoints under `/api/v1`. Its `ScanStore` holds scan data in process memory, so a service restart clears its history.

The Next.js website's current landing-to-report flow does not call this service. `lib/api-client.ts` and the FastAPI implementation are available for a future integration, but the UI does not yet use their scan IDs or SSE stream. The two scan paths should be consolidated before adding account-level history.

## Configuration and secret handling

- `GEMINI_API_KEY` is read by the Next.js server route and must stay out of browser-exposed variables.
- `.env.local` is ignored by Git. `.env.example` contains placeholders only.
- `GEMMA_MODEL` optionally selects a hosted Gemma model.
- `NEXT_PUBLIC_API_BASE_URL` is available to the optional FastAPI API client, but is not required for the current website flow.

## Suggested next steps

1. Choose whether the product will use the Next.js audit route or the FastAPI pipeline as its single scan path.
2. Add persistent storage before promising cross-device or account-based report history.
3. Add Supabase Auth only when users need saved accounts, private-repository access, or team features; protect every data route with ownership checks and database policies at the same time.
4. Connect progress UI to real scan events or remove the staged progress animation.
