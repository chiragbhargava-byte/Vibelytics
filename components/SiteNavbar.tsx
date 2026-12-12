'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';

interface SiteNavbarProps {
  actionLabel?: string;
  actionHref?: string;
  utilityAction?: ReactNode;
}

const NAV_ITEMS = [
  { label: 'What we test', href: '/#checks' },
  { label: 'Live example', href: '/#preview' },
  { label: 'Report', href: '/results', report: true },
];

export default function SiteNavbar({
  actionLabel = 'Start an audit',
  actionHref = '/#scanner',
  utilityAction,
}: SiteNavbarProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const isReportPage = pathname === '/results' || pathname.startsWith('/issues/');

  const auditLinkClass =
    'inline-flex items-center justify-center gap-2 rounded-md bg-primary-container px-4 py-2.5 font-label text-label-md uppercase tracking-wide text-on-primary-container transition-colors hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap';

  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-gutter-lg md:px-page-margin">
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          aria-label="Vibelytics home"
          className="group inline-flex shrink-0 items-center gap-2.5 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <span className="relative grid h-8 w-8 place-items-center rounded-md border border-primary/30 bg-primary/10">
            <span className="h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_12px_rgba(186,255,193,0.6)] transition-transform group-hover:scale-125" />
          </span>
          <span className="font-headline text-title-lg font-semibold tracking-tight text-on-surface">
            vibelytics
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = Boolean(item.report && isReportPage);
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded px-3 py-2 font-label text-label-md uppercase transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                  active
                    ? 'bg-surface-container text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {utilityAction}
          <Link href={actionHref} className={auditLinkClass}>
            {actionLabel}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-site-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          className="grid h-10 w-10 place-items-center rounded-md border border-outline-variant bg-surface-container-low text-on-surface transition-colors hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <nav
        id="mobile-site-navigation"
        aria-label="Mobile navigation"
        className={`${
          menuOpen ? 'block' : 'hidden'
        } border-t border-outline-variant bg-surface-container-low px-gutter-lg py-4 md:hidden`}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = Boolean(item.report && isReportPage);
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                className={`rounded px-3 py-3 font-label text-label-md uppercase transition-colors ${
                  active
                    ? 'bg-surface-container text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          {utilityAction && <div className="mt-2 [&_button]:w-full">{utilityAction}</div>}
          <Link
            href={actionHref}
            onClick={() => setMenuOpen(false)}
            className={`${auditLinkClass} mt-2 w-full`}
          >
            {actionLabel}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </nav>
    </header>
  );
}
