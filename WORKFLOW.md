# Vibelytics — Project Workflow & Status

## 1. What Vibelytics Is About

**Vibelytics** is an AI-powered website and codebase auditor designed for AI-assisted ("vibe-coded") web applications. It pairs a GitHub repository with a live or preview deployment URL to surface issues across four layers:

- **UI & Accessibility (`ui`)** — Layout shifts, responsive issues, contrast, and keyboard focus states.
- **Backend & APIs (`backend`)** — Missing auth guards, unverified webhook signatures, and rate-limiting gaps.
- **Database & Schema (`database`)** — Missing Row Level Security (RLS) policies, tenant isolation gaps, and missing indexes.
- **Security & Secrets (`security`)** — Client-exposed service keys, permissive CORS, and missing security headers.

### Tech Stack
- **Framework:** Next.js `16.5.1` (App Router, Turbopack, Cache Components)
- **Language:** TypeScript (`strict: true`)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/turbopack`)
- **UI & Icons:** shadcn/ui-style primitives (`src/components/ui/`), Lucide React
- **Animation:** Framer Motion (`MotionConfig reducedMotion="user"`)

---

## 2. Application Workflow

```text
[Landing Page (/)]
   │  Enter GitHub repo + Deployment URL (validated)
   ▼
[Demo Scan Progress (/scan)]
   │  Simulated 4-engine pipeline (UI → Backend → Database → Security)
   │  Supports Pause / Resume / Complete / Replay / Error states
   │  Auto-redirects on completion (or manual "View Demo Report")
   ▼
[Demo Analysis Report (/results)]
   │  Severity summary strip (Critical, High, Medium, Low)
   │  Combined category + severity + search filters
   │  "Copy report summary" action
   ▼
[Finding Detail Panel]
      Evidence snippet/URL, confidence score, affected file & line,
      remediation guidance, copyable patch, Escape / backdrop close
```

- **Dashboard (`/dashboard`):** Acts as the central workspace with an inline validated **Start New Demo Scan** form, compact KPI metrics strip, per-engine health breakdown, priority findings preview, and a searchable/filterable recent scans table.
- **Demo vs. Live API Separation:** All current telemetry and findings live in `src/data/demo/dashboard.ts` and are visibly labeled as demo data. `src/lib/api/client.ts` is prepared to switch to live FastAPI endpoints when `NEXT_PUBLIC_API_BASE_URL` is configured.

---

## 3. How the Project Was Tackled

1. **Foundation & Typed Contracts**
   - Defined shared TypeScript interfaces in `src/types/audit.ts` (`ScanRecord`, `AuditFinding`, `DashboardSummary`, `EngineStatus`, `DataSourceMode`).
   - Built `validateGitHubRepo` and `validateWebsiteUrl` in `src/lib/validation.ts` to normalize `owner/repo` shorthand and URLs while returning field-level errors.
   - Isolated demo data (`src/data/demo/dashboard.ts`) from the FastAPI-ready HTTP client (`src/lib/api/client.ts`).

2. **Restrained Dark Design System**
   - Styled around a near-black (`#000000`) and charcoal (`#0a0a0c`) palette with `1px` borders (`rgba(255, 255, 255, 0.08)`), crisp white/gray typography, and violet (`#7c3aed`) reserved for primary actions, active states, and focus rings.
   - Replaced decorative metric cards with hairline-divided strips and a responsive HTML table on `/dashboard`.
   - Added `MotionProvider` (`reducedMotion="user"`) and `@media (prefers-reduced-motion: reduce)` support.

3. **Next.js 16 & Environment Compatibility**
   - Wrapped `searchParams` access in `<Suspense>` on `/dashboard`, `/scan`, and `/results` to satisfy Next.js 16 `cacheComponents: true` prerendering rules.
   - Configured `experimental.turbopackPluginRuntimeStrategy: "forceWorkerThreads"` in `next.config.ts` so Turbopack builds cleanly in restricted Windows environments.
   - Added `suppressHydrationWarning` on `<body>` in `src/app/layout.tsx` to prevent hydration mismatch warnings from browser extensions (e.g. `cz-shortcut-listen`).

---

## 4. Completed Tasks

- [x] **Project Scaffold & Dependencies** — Next.js App Router, TypeScript, Tailwind CSS v4, Lucide icons, Framer Motion, and `clsx` / `tailwind-merge` / `cva`.
- [x] **Reusable UI & Layout Shell** — `Button`, `Badge`, `Card`, `Input`, `Progress`, `Tabs`, `Navbar`, `AppShell` (responsive sidebar + mobile drawer), and `DemoModeBanner`.
- [x] **Landing Page (`/`)** — Hero section, validated GitHub + deployment URL input form with presets, 4-engine overview grid, and 3-step workflow section.
- [x] **Dashboard (`/dashboard`)** — Inline validated demo scan launcher, compact 4-metric strip, per-engine health bars, priority findings list, and filterable `RecentScansTable`.
- [x] **Demo Scan Progress (`/scan`)** — Four staggered engine timelines (`UI`, `Backend`, `Database`, `Security`), target display from query params, `running` / `paused` / `completed` / `error` states, and auto-redirect to `/results`.
- [x] **Demo Analysis Report (`/results`)** — Interactive severity summary cards, combined category + severity + search filters, empty states with **Clear all filters**, **Copy report summary**, and slide-over `FindingDetailPanel` with copyable patches and `Escape` / outside-click close.
- [x] **Quality Checks** — `npm run lint`, `npx tsc --noEmit`, and `npm run build` all pass with 0 errors.

---

## 5. Remaining / Required Improvements & Actions

### Backend & Real Scanning (Required for Production)
- **FastAPI Backend Service:** Implement the REST endpoints expected by `src/lib/api/client.ts`:
  - `GET /api/v1/dashboard`
  - `GET /api/v1/scans`
  - `POST /api/v1/scans`
- **Live Streaming Progress:** Add Server-Sent Events (SSE) or WebSocket streaming for `/scan` so the four engine timelines reflect real analyzer progress instead of the demo timer.
- **Actual Analysis Engines:** Build backend workers for static repo analysis (AST/secret/RLS checks) and headless browser/HTTP inspection for live URLs.
- **Environment Configuration:** Set `NEXT_PUBLIC_API_BASE_URL` in `.env.local` to connect the frontend to FastAPI.

### Frontend & Product Enhancements (Recommended)
- **Authentication & Workspaces:** Add user sign-in (e.g., GitHub OAuth) to audit private repositories and persist scan history per team.
- **Scan-Specific Findings Filtering:** Update `/results` to fetch or filter findings dynamically per `scanId` once backend persistence is in place.
- **Automated Testing:** Add unit tests (Vitest) for `src/lib/validation.ts` and `src/lib/utils.ts`, plus end-to-end tests (Playwright) for the `/`, `/dashboard`, `/scan`, and `/results` flows.
- **Self-Hosted Fonts (Optional):** Switch `Geist` and `Geist Mono` to `next/font/local` if builds must run completely offline without access to `fonts.googleapis.com`.

---

## 6. Commands to Run & Verify

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Lint and typecheck
npm run lint
npx tsc --noEmit

# Production build
npm run build
```
