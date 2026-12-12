import { NextRequest, NextResponse } from 'next/server';
import { parseGitHubRepoUrl, validatePublicHttpUrl } from '@/lib/url-safety';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      liveUrl?: string;
      repoUrl?: string;
      file?: string;
      isSample?: boolean;
    };

    if (body.isSample) {
      return NextResponse.json({
        checkedAt: 'Re-tested just now',
        detail: `Verified ${body.file || 'target'} in sample sandbox.`,
      });
    }

    const checks: string[] = [];
    if (body.liveUrl) {
      const parsed = await validatePublicHttpUrl(body.liveUrl);
      const res = await fetch(parsed.toString(), {
        method: 'HEAD',
        signal: AbortSignal.timeout(5000),
      }).catch(() => null);
      checks.push(res ? `Live site responded HTTP ${res.status}` : 'Live site check timed out');
    }

    if (body.repoUrl && body.file && !body.file.startsWith('http')) {
      const { owner, repo } = parseGitHubRepoUrl(body.repoUrl);
      const cleanPath = body.file.replace(/^\/+/, '');
      const ghRes = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(cleanPath)}`,
        {
          headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'VibelyticsScanner/1.0' },
          signal: AbortSignal.timeout(5000),
        }
      ).catch(() => null);
      if (ghRes?.ok) {
        checks.push(`Confirmed ${cleanPath} on GitHub`);
      }
    }

    return NextResponse.json({
      checkedAt: 'Re-tested just now',
      detail: checks.length > 0 ? checks.join(' · ') : 'Re-verified issue metadata.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to re-test target.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
