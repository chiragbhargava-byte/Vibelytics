import Link from 'next/link';
import { ArrowUpRight, Github, Linkedin } from 'lucide-react';

interface SiteFooterProps {
  contextLabel?: string;
}

const FOOTER_LINKS = [
  { label: 'Start an audit', href: '/#scanner' },
  { label: 'What we test', href: '/#checks' },
  { label: 'Live example', href: '/#preview' },
];

export default function SiteFooter({ contextLabel }: SiteFooterProps) {
  return (
    <footer className="border-t border-outline-variant bg-surface-container-lowest">
      <div className="mx-auto max-w-6xl px-gutter-lg py-10 md:px-page-margin md:py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_0.8fr_1fr] md:gap-12">
          <div className="flex max-w-sm flex-col items-start gap-4">
            <Link href="/" className="inline-flex items-center gap-2.5 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
              <span className="grid h-8 w-8 place-items-center rounded-md border border-primary/30 bg-primary/10">
                <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              </span>
              <span className="font-headline text-title-lg font-semibold tracking-tight text-on-surface">
                vibelytics
              </span>
            </Link>
            <p className="font-body text-body-sm leading-relaxed text-on-surface-variant">
              Clear, evidence-based audits for apps built at the speed of an idea.
            </p>
            <span className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-3 py-1.5 font-label text-[11px] uppercase tracking-wide text-on-surface-variant">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Google Gemma analysis
            </span>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href="https://www.linkedin.com/in/chirag-bhargava-87b9a1407/"
                target="_blank"
                rel="noreferrer"
                aria-label="Visit Chirag's LinkedIn profile"
                className="inline-flex items-center gap-2 rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 font-label text-[11px] uppercase tracking-wide text-on-surface-variant transition-colors hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Linkedin className="h-4 w-4" aria-hidden="true" />
                LinkedIn
              </a>
              <a
                href="https://github.com/chiragbhargava-byte"
                target="_blank"
                rel="noreferrer"
                aria-label="Visit Chirag's GitHub profile"
                className="inline-flex items-center gap-2 rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 font-label text-[11px] uppercase tracking-wide text-on-surface-variant transition-colors hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                GitHub
              </a>
            </div>
          </div>

          <div className="flex flex-col items-start gap-3">
            <h2 className="font-label text-label-md uppercase tracking-wider text-outline">
              Explore
            </h2>
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="font-body text-body-sm text-on-surface-variant transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/results"
              className="inline-flex items-center gap-1 font-body text-body-sm text-on-surface-variant transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              View latest report <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex flex-col items-start gap-3">
            <h2 className="font-label text-label-md uppercase tracking-wider text-outline">
              Built with care
            </h2>
            <p className="font-body text-body-sm leading-relaxed text-on-surface-variant">
              Scans use public website and repository data. Checks are read-only; never enter a
              password or private key as a scan target.
            </p>
            <p className="font-label text-[11px] uppercase tracking-wide text-outline">
              Google Gemma · Read-only checks
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-outline-variant pt-5 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-body text-body-sm text-outline">
            © {new Date().getFullYear()} Vibelytics. Made for builders.
          </span>
          <span className="font-label text-[11px] uppercase tracking-wide text-outline">
            {contextLabel ?? 'Website & source code audit'}
          </span>
        </div>
      </div>
    </footer>
  );
}
