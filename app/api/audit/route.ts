import { GoogleGenAI, Type, type GenerateContentConfig } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { createSampleAuditReport } from '@/lib/sample-audit';
import type { AuditReport } from '@/lib/audit-types';
import { parseGitHubRepoUrl, validatePublicHttpUrl } from '@/lib/url-safety';

const MAX_HTML_CHARS = 35_000;
const MAX_REPO_FILES = 6;
const MAX_FILE_CHARS = 7_500;
const GEMMA_MODEL = process.env.GEMMA_MODEL?.trim() || 'gemma-4-26b-a4b-it';
const GEMMA_FALLBACK_MODELS = ['gemma-4-31b-it', 'gemma-4-26b-a4b-it'];

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isTemporaryModelError(error: unknown): boolean {
  const candidate = error as { status?: number; code?: number | string; message?: string };
  const status = Number(candidate?.status ?? candidate?.code);
  return (
    [429, 500, 503].includes(status) ||
    /\b(?:429|500|503)\b|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded/i.test(
      candidate?.message ?? getErrorMessage(error)
    )
  );
}

function getFriendlyModelError(error: unknown): string {
  const message = getErrorMessage(error);
  if (isTemporaryModelError(error)) {
    return 'Google Gemma is temporarily busy. We tried the backup Gemma model too. Please select Replay Scan and try again in a few minutes.';
  }

  try {
    const parsed = JSON.parse(message) as { error?: { message?: string } };
    return parsed.error?.message || message;
  } catch {
    return message;
  }
}

interface LiveSiteProbe {
  url: string;
  host: string;
  status: number;
  latencyMs: number;
  headers: Record<string, string>;
  title: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  viewportMeta: string;
  h1Count: number;
  hasRobotsTxt: boolean;
  hasSitemapXml: boolean;
  secretPatternHits: string[];
  htmlExcerpt: string;
}

interface RepoProbe {
  normalizedUrl: string;
  slug: string;
  defaultBranch: string;
  description: string;
  language: string;
  filePathsSample: string[];
  inspectedFiles: { path: string; content: string }[];
}

function extractMetaContent(html: string, pattern: RegExp): string {
  const match = html.match(pattern);
  return match?.[1]?.trim() ?? '';
}

function scanHtmlForSecretPatterns(html: string): string[] {
  const patterns: { label: string; regex: RegExp }[] = [
    { label: 'NEXT_PUBLIC_SUPABASE_SERVICE_ROLE / SERVICE_KEY reference', regex: /NEXT_PUBLIC_[A-Z0-9_]*SERVICE[A-Z0-9_]*/i },
    { label: 'Exposed sk_live_ or sk_test_ Stripe secret pattern', regex: /\bsk_(live|test)_[A-Za-z0-9]{12,}\b/ },
    { label: 'Exposed Google API key pattern (AIza...)', regex: /\bAIza[0-9A-Za-z_-]{20,}\b/ },
    { label: 'Exposed GitHub PAT pattern (ghp_...)', regex: /\bghp_[A-Za-z0-9]{20,}\b/ },
  ];
  return patterns.filter((p) => p.regex.test(html)).map((p) => p.label);
}

async function probeLiveSite(rawUrl: string): Promise<LiveSiteProbe> {
  let currentUrl = (await validatePublicHttpUrl(rawUrl)).toString();
  const start = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    let res: Response | null = null;
    for (let hop = 0; hop < 4; hop++) {
      res = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'VibelyticsScanner/1.0 (+https://vibelytics.app)',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      });
      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) break;
        const resolved = new URL(location, currentUrl).toString();
        currentUrl = (await validatePublicHttpUrl(resolved)).toString();
        continue;
      }
      break;
    }

    if (!res) {
      throw new Error('Unable to fetch target URL.');
    }

    const parsed = new URL(currentUrl);
    const latencyMs = Date.now() - start;
    const rawText = await res.text();
    const html = rawText.slice(0, MAX_HTML_CHARS);

    const headers: Record<string, string> = {};
    for (const key of [
      'content-security-policy',
      'strict-transport-security',
      'x-frame-options',
      'x-content-type-options',
      'referrer-policy',
      'cache-control',
      'server',
    ]) {
      const val = res.headers.get(key);
      if (val) headers[key] = val;
    }

    const title = extractMetaContent(html, /<title[^>]*>([^<]+)<\/title>/i);
    const metaDescription =
      extractMetaContent(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
      extractMetaContent(html, /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const ogTitle =
      extractMetaContent(html, /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i) ||
      extractMetaContent(html, /<meta[^>]+content=["']([^"']*)["'][^>]+property=["']og:title["']/i);
    const ogDescription =
      extractMetaContent(html, /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']*)["']/i) ||
      extractMetaContent(html, /<meta[^>]+content=["']([^"']*)["'][^>]+property=["']og:description["']/i);
    const ogImage =
      extractMetaContent(html, /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)["']/i) ||
      extractMetaContent(html, /<meta[^>]+content=["']([^"']*)["'][^>]+property=["']og:image["']/i);
    const viewportMeta = extractMetaContent(
      html,
      /<meta[^>]+name=["']viewport["'][^>]+content=["']([^"']*)["']/i
    );
    const h1Count = (html.match(/<h1[\s>]/gi) ?? []).length;

    const origin = parsed.origin;
    const [robotsRes, sitemapRes] = await Promise.all([
      fetch(`${origin}/robots.txt`, { method: 'GET', signal: AbortSignal.timeout(3000) }).catch(() => null),
      fetch(`${origin}/sitemap.xml`, { method: 'GET', signal: AbortSignal.timeout(3000) }).catch(() => null),
    ]);

    return {
      url: parsed.toString(),
      host: parsed.host,
      status: res.status,
      latencyMs,
      headers,
      title,
      metaDescription,
      ogTitle,
      ogDescription,
      ogImage,
      viewportMeta,
      h1Count,
      hasRobotsTxt: Boolean(robotsRes && robotsRes.ok),
      hasSitemapXml: Boolean(sitemapRes && sitemapRes.ok),
      secretPatternHits: scanHtmlForSecretPatterns(html),
      htmlExcerpt: html.replace(/\s+/g, ' ').slice(0, 3500),
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function probeGitHubRepo(rawRepoUrl: string): Promise<RepoProbe> {
  const { owner, repo, normalizedUrl } = parseGitHubRepoUrl(rawRepoUrl);
  const ghHeaders: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'VibelyticsScanner/1.0',
  };

  const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
    headers: ghHeaders,
    signal: AbortSignal.timeout(8000),
  });

  if (!repoRes.ok) {
    if (repoRes.status === 404) {
      throw new Error(`GitHub repository ${owner}/${repo} was not found or is private.`);
    }
    throw new Error(`GitHub API returned status ${repoRes.status} for ${owner}/${repo}.`);
  }

  const repoMeta = (await repoRes.json()) as {
    default_branch?: string;
    description?: string;
    language?: string;
  };
  const defaultBranch = repoMeta.default_branch || 'main';

  const treeRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(defaultBranch)}?recursive=1`,
    { headers: ghHeaders, signal: AbortSignal.timeout(8000) }
  );

  let allFiles: string[] = [];
  if (treeRes.ok) {
    const treeData = (await treeRes.json()) as { tree?: { path: string; type: string }[] };
    allFiles = (treeData.tree ?? [])
      .filter((item) => item.type === 'blob')
      .map((item) => item.path);
  }

  const priorityPatterns = [
    /^package\.json$/i,
    /^\.env\.example$/i,
    /^(src\/)?app\/layout\.(tsx|jsx|ts|js)$/i,
    /^(src\/)?app\/page\.(tsx|jsx|ts|js)$/i,
    /^(src\/)?app\/api\/.+\.(ts|js)$/i,
    /^pages\/api\/.+\.(ts|js)$/i,
    /supabase\/.*\.sql$/i,
    /prisma\/schema\.prisma$/i,
    /(db|supabase|firebase|auth|client)\.(ts|tsx|js|jsx)$/i,
    /next\.config\.(ts|mjs|js)$/i,
    /index\.html$/i,
  ];

  const selectedPaths: string[] = [];
  for (const pat of priorityPatterns) {
    for (const filePath of allFiles) {
      if (selectedPaths.length >= MAX_REPO_FILES) break;
      if (pat.test(filePath) && !selectedPaths.includes(filePath)) {
        selectedPaths.push(filePath);
      }
    }
  }

  const inspectedFiles: { path: string; content: string }[] = [];
  await Promise.all(
    selectedPaths.map(async (filePath) => {
      try {
        const rawRes = await fetch(
          `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(defaultBranch)}/${filePath}`,
          { signal: AbortSignal.timeout(5000) }
        );
        if (rawRes.ok) {
          const text = await rawRes.text();
          inspectedFiles.push({
            path: filePath,
            content: text.slice(0, MAX_FILE_CHARS),
          });
        }
      } catch {
        // Skip unreadable individual files
      }
    })
  );

  return {
    normalizedUrl,
    slug: `${owner}/${repo}`,
    defaultBranch,
    description: repoMeta.description || '',
    language: repoMeta.language || 'Unknown',
    filePathsSample: allFiles.slice(0, 60),
    inspectedFiles,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { liveUrl?: string; repoUrl?: string };
    const rawLiveUrl = (body.liveUrl ?? '').trim();
    const rawRepoUrl = (body.repoUrl ?? '').trim();

    if (!rawLiveUrl || !rawRepoUrl) {
      return NextResponse.json(
        {
          error: 'Please fill in both the Live Website URL and GitHub Repository fields before starting the audit.',
        },
        { status: 400 }
      );
    }

    const isSampleTarget =
      rawLiveUrl.toLowerCase().includes('shop-vibe.vercel.app') &&
      rawRepoUrl.toLowerCase().includes('alex-dev/shop-vibe');

    if (isSampleTarget) {
      const sample = createSampleAuditReport(
        rawLiveUrl,
        rawRepoUrl
      );
      return NextResponse.json({ report: sample });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          error:
            'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to analyze live URLs and repositories, or use the "Fill sample: shop-vibe" demo.',
        },
        { status: 500 }
      );
    }

    const startedAt = Date.now();
    const [liveProbe, repoProbe] = await Promise.all([
      rawLiveUrl ? probeLiveSite(rawLiveUrl) : Promise.resolve(null),
      rawRepoUrl ? probeGitHubRepo(rawRepoUrl) : Promise.resolve(null),
    ]);

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const auditContext = {
      liveSite: liveProbe,
      githubRepo: repoProbe,
    };

    const contents = `Analyze this scanned web application and produce a full-stack Vibelytics audit report in plain English for a non-expert builder.

Scanned Data:
${JSON.stringify(auditContext, null, 2)}`;
    const config: GenerateContentConfig = {
        systemInstruction: `You are Vibelytics, a plain-English full-stack code & website auditor built for creators shipping AI-built ("vibe-coded") apps.
Evaluate the target across 5 pillars: Frontend, Backend, Database, Security, and SEO.
Rules:
1. Ground every finding strictly in the provided liveSite headers/HTML/meta/timings and githubRepo file paths/contents. Never invent secret values.
2. Produce 4 to 6 concrete, high-value findings covering relevant categories (frontend, backend, database, security, seo). If a category looks clean, you may still report an Info optimization or positive/hardening tip.
3. Explain "what", "why", "summary", "impact", and "remediation" in crystal-clear, beginner-friendly plain English without heavy jargon.
4. Provide realistic "evidenceLines" (2 to 5 lines from the inspected HTML/code or headers), a "prompt" the builder can paste into an AI coding editor, and concise "diffBefore"/"diffAfter" + "patchLines".
5. Keep "headline" short (max 8 words, e.g. "2 critical fixes before you launch") and "description" to 1-2 sentences.
6. Produce 5 to 6 concise terminal-style "logs" lines starting with "> " summarizing what was checked.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            description: { type: Type.STRING },
            baseOverallScore: { type: Type.INTEGER },
            scores: {
              type: Type.OBJECT,
              properties: {
                frontend: { type: Type.INTEGER },
                backend: { type: Type.INTEGER },
                database: { type: Type.INTEGER },
                security: { type: Type.INTEGER },
                seo: { type: Type.INTEGER },
              },
              required: ['frontend', 'backend', 'database', 'security', 'seo'],
            },
            logs: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  tone: { type: Type.STRING },
                  text: { type: Type.STRING },
                },
                required: ['tone', 'text'],
              },
            },
            issues: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  severity: { type: Type.STRING },
                  cwe: { type: Type.STRING },
                  confidence: { type: Type.INTEGER },
                  file: { type: Type.STRING },
                  location: { type: Type.STRING },
                  title: { type: Type.STRING },
                  what: { type: Type.STRING },
                  why: { type: Type.STRING },
                  summary: { type: Type.STRING },
                  impact: { type: Type.STRING },
                  evidenceLines: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        lineNumber: { type: Type.INTEGER },
                        code: { type: Type.STRING },
                        highlight: { type: Type.BOOLEAN },
                      },
                      required: ['lineNumber', 'code'],
                    },
                  },
                  remediation: { type: Type.STRING },
                  prompt: { type: Type.STRING },
                  diffBefore: { type: Type.STRING },
                  diffAfter: { type: Type.STRING },
                  patchLines: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: [
                  'category',
                  'severity',
                  'cwe',
                  'confidence',
                  'file',
                  'location',
                  'title',
                  'what',
                  'why',
                  'summary',
                  'impact',
                  'evidenceLines',
                  'remediation',
                  'prompt',
                  'diffBefore',
                  'diffAfter',
                  'patchLines',
                ],
              },
            },
          },
          required: ['headline', 'description', 'baseOverallScore', 'scores', 'logs', 'issues'],
        },
    };

    const modelCandidates = [...new Set([GEMMA_MODEL, ...GEMMA_FALLBACK_MODELS])];
    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | undefined;
    let usedModel = GEMMA_MODEL;
    let lastModelError: unknown;

    for (const model of modelCandidates) {
      try {
        response = await ai.models.generateContent({ model, contents, config });
        usedModel = model;
        break;
      } catch (error) {
        lastModelError = error;
        if (!isTemporaryModelError(error)) throw error;
      }
    }

    if (!response) throw lastModelError ?? new Error('Google Gemma did not return a response.');

    const rawJson = (response.text ?? '').trim();
    if (!rawJson) {
      return NextResponse.json(
        { error: 'Audit model returned an empty response. Please try again.' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawJson) as Omit<
      AuditReport,
      'id' | 'createdAt' | 'liveUrl' | 'repoUrl' | 'displayLiveHost' | 'displayRepoSlug' | 'isSample' | 'durationSeconds'
    >;

    const categoryLabelMap: Record<string, string> = {
      frontend: 'Frontend',
      backend: 'Backend',
      database: 'Database',
      security: 'Security',
      seo: 'SEO Rank',
    };

    const allowedCategories = new Set(['frontend', 'backend', 'database', 'security', 'seo']);
    const allowedSeverities = new Set(['Critical', 'Warning', 'Info']);
    const allowedTones = new Set(['outline', 'primary', 'warning', 'error', 'surface']);

    const clampScore = (n: number) => Math.max(0, Math.min(100, Math.round(Number(n) || 75)));
    const durationSeconds = Number(((Date.now() - startedAt) / 1000).toFixed(1));
    const reportNumber = Math.floor(1000 + Math.random() * 8999);

    const report: AuditReport = {
      id: `VBL-${reportNumber}`,
      createdAt: new Date().toISOString(),
      liveUrl: liveProbe?.url ?? '',
      repoUrl: repoProbe?.normalizedUrl ?? '',
      displayLiveHost: liveProbe?.host ?? 'No live URL provided',
      displayRepoSlug: repoProbe?.slug ?? 'No repo linked',
      isSample: false,
      durationSeconds: Math.max(1.2, durationSeconds),
      headline: parsed.headline,
      description: parsed.description,
      baseOverallScore: clampScore(parsed.baseOverallScore),
      scores: {
        frontend: clampScore(parsed.scores.frontend),
        backend: clampScore(parsed.scores.backend),
        database: clampScore(parsed.scores.database),
        security: clampScore(parsed.scores.security),
        seo: clampScore(parsed.scores.seo),
      },
      logs: [
        { tone: 'primary', text: `> Google Gemma analysis completed (${usedModel}).` },
        ...(parsed.logs ?? []),
      ].slice(0, 7).map((l) => ({
        tone: (allowedTones.has(l.tone) ? l.tone : 'surface') as AuditReport['logs'][number]['tone'],
        text: l.text.startsWith('>') ? l.text : `> ${l.text}`,
      })),
      issues: (parsed.issues ?? []).map((issue, idx) => {
        const cat = allowedCategories.has(issue.category) ? issue.category : 'security';
        const sev = allowedSeverities.has(issue.severity) ? issue.severity : 'Warning';
        return {
          id: String(idx),
          category: cat as AuditReport['issues'][number]['category'],
          severity: sev as AuditReport['issues'][number]['severity'],
          label: categoryLabelMap[cat] ?? 'Security',
          cwe: issue.cwe || 'CHK-01',
          confidence: clampScore(issue.confidence || 92),
          file: issue.file || 'app/page.tsx',
          location: issue.location || `${issue.file || 'app/page.tsx'}:L1`,
          title: issue.title,
          what: issue.what,
          why: issue.why,
          summary: issue.summary,
          impact: issue.impact,
          evidenceLines: (issue.evidenceLines ?? []).slice(0, 8),
          remediation: issue.remediation,
          prompt: issue.prompt,
          diffBefore: issue.diffBefore,
          diffAfter: issue.diffAfter,
          patchLines: (issue.patchLines ?? []).slice(0, 12),
          status: 'open',
          lastCheckedText: 'Checked just now',
        };
      }),
    };

    return NextResponse.json({ report });
  } catch (err) {
    const message = getFriendlyModelError(err);
    return NextResponse.json({ error: message }, { status: isTemporaryModelError(err) ? 503 : 400 });
  }
}
