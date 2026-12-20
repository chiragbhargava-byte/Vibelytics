import type { AuditReport } from './audit-types';

export function createSampleAuditReport(
  liveUrl = 'https://shop-vibe.vercel.app',
  repoUrl = 'https://github.com/alex-dev/shop-vibe'
): AuditReport {
  return {
    id: 'VBL-4092',
    createdAt: '2026-12-11T00:00:00.000Z',
    liveUrl,
    repoUrl,
    displayLiveHost: 'shop-vibe.vercel.app',
    displayRepoSlug: 'alex-dev/shop-vibe',
    isSample: true,
    durationSeconds: 11.4,
    headline: '3 critical fixes before you launch',
    description:
      'Your frontend looks solid, but AI left a public database key and two unprotected routes. Select any issue below to copy the plain-English fix.',
    baseOverallScore: 74,
    scores: {
      frontend: 92,
      backend: 78,
      database: 45,
      security: 32,
      seo: 88,
    },
    logs: [
      { tone: 'outline', text: '> Connected to shop-vibe.vercel.app (HTTP 200)' },
      { tone: 'primary', text: '> Frontend check complete — 1 mobile overflow warning' },
      { tone: 'warning', text: '> Backend probe: /api/contact returned 500 on empty email' },
      { tone: 'error', text: '> Database risk: public.users table missing RLS policy' },
      { tone: 'error', text: '> Security alert: NEXT_PUBLIC_SUPABASE_SERVICE_ROLE found in bundle' },
      { tone: 'primary', text: '> Audit complete in 11.4s — 6 findings ready to fix' },
    ],
    issues: [
      {
        id: '0',
        category: 'security',
        severity: 'Critical',
        label: 'Security',
        cwe: 'CWE-798',
        confidence: 98,
        file: 'src/lib/db.js',
        location: 'src/components/AdminPanel.tsx:L14-L19',
        title: 'Supabase service key exposed in browser code',
        what: 'Your admin database key is prefixed with NEXT_PUBLIC_, which sends it directly to every visitor\'s browser.',
        why: 'Anyone who opens browser DevTools can copy this key and read, edit, or delete every row in your database.',
        summary:
          'NEXT_PUBLIC_SUPABASE_SERVICE_ROLE is referenced inside a client component, bypassing Row-Level Security.',
        impact:
          'Any visitor can extract the admin key from the browser bundle and read, edit, or delete all database tables.',
        evidenceLines: [
          { lineNumber: 14, code: '  const supabase = createClient(' },
          { lineNumber: 15, code: '    process.env.NEXT_PUBLIC_SUPABASE_URL!,' },
          {
            lineNumber: 16,
            code: '    process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE!',
            highlight: true,
          },
          { lineNumber: 17, code: '  );' },
        ],
        remediation:
          'Move privileged database mutations to a server-only Next.js Route Handler or FastAPI endpoint using a private environment variable without the NEXT_PUBLIC_ prefix.',
        prompt:
          '"In src/lib/db.js, replace NEXT_PUBLIC_SUPABASE_SERVICE_KEY with NEXT_PUBLIC_SUPABASE_ANON_KEY so the admin secret never ships to the browser. Move any admin-only database calls into a server API route."',
        diffBefore: '- const key = process.env.NEXT_PUBLIC_SUPABASE_SERVICE_KEY;',
        diffAfter: '+ const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;',
        patchLines: [
          '// src/app/api/admin/route.ts (server-only)',
          "+ import { createClient } from '@supabase/supabase-js';",
          '+ const supabase = createClient(',
          '+   process.env.SUPABASE_URL!,',
          '+   process.env.SUPABASE_SERVICE_ROLE_KEY!',
          '+ );',
        ],
        status: 'open',
        lastCheckedText: 'Last checked 11s ago',
      },
      {
        id: '1',
        category: 'database',
        severity: 'Critical',
        label: 'Database',
        cwe: 'CWE-284',
        confidence: 96,
        file: 'supabase/migrations/001.sql',
        location: 'supabase/migrations/001.sql:L1-L8',
        title: 'Users table missing Row-Level Security (RLS)',
        what: 'The "users" table has public read access enabled without an RLS policy checking who is logged in.',
        why: 'Strangers can query your /rest/v1/users endpoint and download customer emails without signing in.',
        summary:
          'Row-Level Security is disabled on public.users, exposing all stored user profiles to unauthenticated REST queries.',
        impact:
          'Anyone with your public anon key can dump every customer email address, name, and account metadata from the database.',
        evidenceLines: [
          { lineNumber: 1, code: 'CREATE TABLE public.users (' },
          { lineNumber: 2, code: '  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),' },
          { lineNumber: 3, code: '  email text UNIQUE NOT NULL' },
          { lineNumber: 4, code: ');', highlight: true },
        ],
        remediation:
          'Enable Row-Level Security immediately after creating the users table and restrict SELECT and UPDATE policies to the authenticated record owner.',
        prompt:
          '"Enable Row-Level Security on the users table in Supabase and add a policy so authenticated users can only select and update rows where auth.uid() = id."',
        diffBefore: '- CREATE TABLE users (id uuid, email text);',
        diffAfter:
          '+ ALTER TABLE users ENABLE ROW LEVEL SECURITY; CREATE POLICY "own_row" ON users FOR SELECT USING (auth.uid() = id);',
        patchLines: [
          '-- supabase/migrations/001.sql',
          '+ ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;',
          '+ CREATE POLICY "Users can read own row"',
          '+   ON public.users FOR SELECT',
          '+   USING (auth.uid() = id);',
        ],
        status: 'open',
        lastCheckedText: 'Last checked 11s ago',
      },
      {
        id: '2',
        category: 'backend',
        severity: 'Warning',
        label: 'Backend',
        cwe: 'CWE-20',
        confidence: 93,
        file: 'app/api/contact/route.js',
        location: 'app/api/contact/route.js:L4-L9',
        title: 'Contact form crashes with 500 on empty email',
        what: 'Your POST handler reads req.body.email.trim() without checking if email exists first.',
        why: 'Bots or accidental empty submissions crash your server function and show users a broken error page.',
        summary:
          'The contact endpoint calls .trim() directly on an unvalidated request body field, throwing a TypeError when omitted.',
        impact:
          'Legitimate visitors who click submit early or automated crawlers trigger unhandled 500 server crashes and noisy error alerts.',
        evidenceLines: [
          { lineNumber: 4, code: 'export async function POST(req) {' },
          { lineNumber: 5, code: '  const body = await req.json();' },
          { lineNumber: 6, code: '  const cleanEmail = body.email.trim();', highlight: true },
          { lineNumber: 7, code: '  return Response.json({ ok: true });' },
        ],
        remediation:
          'Validate that body.email is a non-empty string before calling string methods and return a clear 400 Bad Request JSON error.',
        prompt:
          '"In app/api/contact/route.js, validate that email is a non-empty string before calling .trim(), and return HTTP 400 with a friendly JSON message if missing."',
        diffBefore: '- const cleanEmail = body.email.trim();',
        diffAfter:
          '+ if (!body?.email) return Response.json({ error: "Email required" }, { status: 400 }); const cleanEmail = body.email.trim();',
        patchLines: [
          '// app/api/contact/route.js',
          '+ if (typeof body?.email !== "string" || !body.email.trim()) {',
          '+   return Response.json({ error: "Please enter a valid email." }, { status: 400 });',
          '+ }',
          '+ const cleanEmail = body.email.trim().toLowerCase();',
        ],
        status: 'open',
        lastCheckedText: 'Last checked 11s ago',
      },
      {
        id: '3',
        category: 'backend',
        severity: 'Warning',
        label: 'Backend',
        cwe: 'CWE-770',
        confidence: 91,
        file: 'app/api/generate/route.js',
        location: 'app/api/generate/route.js:L1-L6',
        title: 'No rate limit on AI generation endpoint',
        what: 'Anyone can call /api/generate thousands of times per minute without authentication or throttling.',
        why: 'A single script could drain your OpenAI or Anthropic API credits overnight.',
        summary:
          'The /api/generate POST route invokes an external LLM provider with zero authentication, quota, or IP rate limiting.',
        impact:
          'Automated scripts can trigger unbounded LLM token spend and exhaust your API billing quota within minutes.',
        evidenceLines: [
          { lineNumber: 1, code: 'export async function POST(req) {' },
          { lineNumber: 2, code: '  const { prompt } = await req.json();' },
          { lineNumber: 3, code: '  return callOpenAI(prompt);', highlight: true },
          { lineNumber: 4, code: '}' },
        ],
        remediation:
          'Require an authenticated session or enforce per-IP sliding-window rate limiting and payload length bounds before invoking AI APIs.',
        prompt:
          '"Add IP-based rate limiting (max 10 requests per minute) and session auth check to app/api/generate/route.js before calling the AI SDK."',
        diffBefore: '- export async function POST(req) { return callOpenAI(req); }',
        diffAfter:
          '+ export async function POST(req) { await enforceRateLimit(req); return callOpenAI(req); }',
        patchLines: [
          '// app/api/generate/route.js',
          '+ export async function POST(req) {',
          '+   const allowed = await enforceRateLimit(req, { limit: 10, windowSec: 60 });',
          '+   if (!allowed) return Response.json({ error: "Too many requests" }, { status: 429 });',
          '+   return callOpenAI(req);',
          '+ }',
        ],
        status: 'open',
        lastCheckedText: 'Last checked 11s ago',
      },
      {
        id: '4',
        category: 'frontend',
        severity: 'Warning',
        label: 'Frontend',
        cwe: 'UI-LAYOUT',
        confidence: 95,
        file: 'components/PricingTable.jsx',
        location: 'components/PricingTable.jsx:L18-L24',
        title: 'Pricing table overflows horizontally on 375px mobile',
        what: 'A fixed min-w-[680px] class on the comparison table forces mobile visitors to scroll sideways.',
        why: 'Mobile visitors cannot see the "Get Started" button cleanly without pinching or dragging the page.',
        summary:
          'PricingTable enforces a 680px minimum table width without a scrollable wrapper, causing horizontal viewport overflow on phones.',
        impact:
          'Over half of mobile visitors see clipped pricing columns and off-screen checkout buttons on 375px screens.',
        evidenceLines: [
          { lineNumber: 18, code: '<section className="py-12 px-4">' },
          { lineNumber: 19, code: '  <table className="min-w-[680px] w-full">', highlight: true },
          { lineNumber: 20, code: '    <thead>...</thead>' },
          { lineNumber: 21, code: '  </table>' },
        ],
        remediation:
          'Wrap the comparison table in an overflow-x-auto container on mobile or render stacked plan cards below the md breakpoint.',
        prompt:
          '"In components/PricingTable.jsx, wrap the table in an overflow-x-auto container and stack plan cards vertically on mobile screens."',
        diffBefore: '- <table className="min-w-[680px] w-full">',
        diffAfter: '+ <div className="w-full overflow-x-auto"><table className="w-full">',
        patchLines: [
          '// components/PricingTable.jsx',
          '+ <div className="w-full overflow-x-auto rounded-md border">',
          '+   <table className="w-full min-w-[540px] md:min-w-0">',
          '+     {/* responsive plan rows */}',
          '+   </table>',
          '+ </div>',
        ],
        status: 'open',
        lastCheckedText: 'Last checked 11s ago',
      },
      {
        id: '5',
        category: 'seo',
        severity: 'Info',
        label: 'SEO Rank',
        cwe: 'SEO-META',
        confidence: 99,
        file: 'app/layout.jsx',
        location: 'app/layout.jsx:L3-L7',
        title: 'Missing OpenGraph image & meta description',
        what: 'Your root layout only sets a page title and leaves out description and social preview tags.',
        why: 'Google shows generic body text in search results, and links shared on X or Discord look blank.',
        summary:
          'Root metadata exports only a static title, omitting meta description and OpenGraph social card attributes.',
        impact:
          'Lower click-through rates from Google search snippets and blank link previews when shared on social feeds or Slack.',
        evidenceLines: [
          { lineNumber: 3, code: 'export const metadata = {' },
          { lineNumber: 4, code: '  title: "ShopVibe",', highlight: true },
          { lineNumber: 5, code: '};' },
        ],
        remediation:
          'Add a concise 140–155 character meta description and complete openGraph metadata including title, description, and preview image.',
        prompt:
          '"In app/layout.jsx, add a clear meta description (140-155 chars) and OpenGraph title, description, and image to the metadata export."',
        diffBefore: '- export const metadata = { title: "ShopVibe" };',
        diffAfter:
          '+ export const metadata = { title: "ShopVibe", description: "Curated streetwear drops.", openGraph: { images: ["/og.jpg"] } };',
        patchLines: [
          '// app/layout.jsx',
          '+ export const metadata = {',
          '+   title: "ShopVibe — Curated Streetwear",',
          '+   description: "Discover limited-run indie streetwear drops with instant checkout.",',
          '+   openGraph: { images: ["/og.jpg"] },',
          '+ };',
        ],
        status: 'open',
        lastCheckedText: 'Last checked 11s ago',
      },
    ],
  };
}
