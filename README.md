# Vibelytics

Vibelytics audits vibe-coded web apps across frontend, backend, database, security, and SEO. It accepts a public website URL, a public GitHub repository URL, or both, then presents evidence, beginner-friendly explanations, and suggested fixes.

## Stack

- **Web app:** Next.js App Router, React, TypeScript, Tailwind CSS
- **AI audit:** Google GenAI SDK with a hosted Google Gemma model (server-side only)
- **Live inspection:** bounded HTTP checks and GitHub's public API
- **Additional API:** FastAPI in `backend/` with five rule-based audit engines and SSE progress events

The landing, scan, results, and issue detail screens are under `app/` and `components/`. The website flow calls `POST /api/audit`, which gathers public evidence and asks Gemma to produce the report. FastAPI is an additional API service; the website's current scan flow does not depend on it.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the request flow, API routes, storage behavior, and current integration boundaries.

## Run the website

Prerequisites: Node.js 20 or newer and a Google AI Studio API key with access to a hosted Gemma model.

1. Install dependencies: `npm install` (or `bun install`).
2. Copy `.env.example` to `.env.local`.
3. Set `GEMINI_API_KEY` to your Google AI Studio key. Keep it server-side; do not prefix it with `NEXT_PUBLIC_`.
4. Optionally set `GEMMA_MODEL`. The default is `gemma-4-26b-a4b-it`.
5. Start the app: `npm run dev`.
6. Open `http://localhost:3000`.

The **Fill sample: shop-vibe** action loads the bundled demonstration report and does not require an API key. Real targets require `GEMINI_API_KEY`.

## Run the FastAPI service

In a second terminal, from the repository root:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
uvicorn app.main:app --app-dir backend --reload --port 8000
```

The API health endpoint is `http://localhost:8000/api/v1/health`; interactive docs are at `http://localhost:8000/docs`. Its scan state is currently held in memory, so restarting the service clears scan history. The Next.js website uses its own `/api/audit` route today.

## Configuration

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | For live website audits | Server-side Google AI Studio key used by the Google GenAI SDK to call Gemma. |
| `GEMMA_MODEL` | No | Hosted Gemma model ID; defaults to `gemma-4-26b-a4b-it`. |
| `NEXT_PUBLIC_API_BASE_URL` | No | Optional FastAPI base URL for frontend API clients, for example `http://localhost:8000`. The current landing-to-report flow uses `/api/audit`. |

## What a live audit checks

The app makes read-only requests to the URL the user submits and to public GitHub endpoints. It checks HTTP/security headers, page metadata and headings, robots/sitemap availability, selected repository files, and common exposed-key patterns. Gemma receives only this bounded evidence and generates a structured report with findings, evidence, remediation guidance, and coding prompts. The app does not attempt login, exploit vulnerabilities, or scrape search rankings.

## Maintainer

[LinkedIn](https://www.linkedin.com/in/chirag-bhargava-87b9a1407/) · [GitHub](https://github.com/chiragbhargava-byte)

## Project map

```text
app/                  Next.js routes and server API handlers
components/            Landing, live scan, results, and issue detail UI
lib/                   Audit contracts, URL safety, storage, and report mapping
backend/app/            FastAPI routes, probes, rule-based engines, and in-memory store
design/                 Reference screen designs and prompt
vibelytics-architecture-report.canvas.tsx
                        Architecture notes and planned improvements
```

## Troubleshooting

- **Missing API key:** add `GEMINI_API_KEY` to `.env.local`, then restart Next.js.
- **Model unavailable:** choose a Gemma model enabled for your Google AI Studio key and set its ID in `GEMMA_MODEL`.
- **Target rejected:** only public HTTP/HTTPS websites and public GitHub repositories are supported by the live scanner.
- **Private repository:** private GitHub access is not configured; use the sample or a public repository.
