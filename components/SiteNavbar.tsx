'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, X, LayoutDashboard, Activity, FileSearch, House, ShieldCheck, CircleHelp } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';

interface SiteNavbarProps {
  actionLabel?: string;
  actionHref?: string;
  utilityAction?: ReactNode;
}

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Scan Progress', href: '/scan', icon: Activity },
  { label: 'Audit Results', href: '/results', icon: FileSearch },
  { label: 'Home', href: '/', icon: House },
];

export default function SiteNavbar({
  actionLabel = 'Start an audit',
  actionHref = '/#scanner',
  utilityAction,
}: SiteNavbarProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const isReportPage = pathname === '/results' || pathname.startsWith('/issues/');

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const auditLinkClass =
    'inline-flex items-center justify-center gap-2 rounded-md bg-primary-container px-4 py-2.5 font-label text-label-md uppercase tracking-wide text-on-primary-container transition-colors hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap';

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-gutter-lg md:px-page-margin">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              aria-controls="vibelytics-navigation-drawer"
              onClick={() => setMenuOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-md border border-outline-variant bg-surface-container-low text-on-surface transition-colors hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span className="flex flex-col gap-1" aria-hidden="true"><span className="h-0.5 w-4 bg-current"/><span className="h-0.5 w-4 bg-current"/><span className="h-0.5 w-4 bg-current"/></span>
            </button>
            <Link href="/" aria-label="Vibelytics home" className="group inline-flex items-center gap-2.5 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
              <span className="grid h-8 w-8 place-items-center rounded-md border border-primary/30 bg-primary/10">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true"/>
              </span>
              <span className="font-headline text-title-lg font-semibold tracking-tight text-on-surface">Vibelytics</span>
            </Link>
          </div>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            <Link href="/#checks" className="rounded px-3 py-2 font-label text-label-md uppercase text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface">Checks</Link>
            <Link href="/#preview" className="rounded px-3 py-2 font-label text-label-md uppercase text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface">How it works</Link>
            <Link href="/results" aria-current={isReportPage ? 'page' : undefined} className={`rounded px-3 py-2 font-label text-label-md uppercase transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${isReportPage ? 'bg-surface-container text-primary' : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'}`}>Report</Link>
          </nav>

          <div className="flex items-center gap-2">
            {utilityAction && <div className="hidden sm:block">{utilityAction}</div>}
            <Link href={actionHref} className={auditLinkClass}>{actionLabel}<ArrowUpRight className="h-4 w-4" aria-hidden="true"/></Link>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-[60]" role="presentation">
          <button type="button" aria-label="Close navigation overlay" onClick={() => setMenuOpen(false)} className="absolute inset-0 h-full w-full cursor-default bg-black/40 backdrop-blur-[2px]"/>
          <aside id="vibelytics-navigation-drawer" role="dialog" aria-modal="true" aria-label="Vibelytics navigation" className="absolute inset-y-0 left-0 flex w-[min(360px,88vw)] flex-col border-r border-outline-variant bg-surface shadow-2xl">
            <div className="flex h-[72px] items-center justify-between border-b border-outline-variant px-6">
              <Link href="/" onClick={() => setMenuOpen(false)} className="inline-flex items-center gap-3 font-headline text-title-lg font-semibold text-on-surface">
                <span className="grid h-8 w-8 place-items-center rounded-md bg-primary-container text-on-primary-container"><ShieldCheck className="h-4 w-4"/></span>
                Vibelytics
              </Link>
              <button type="button" aria-label="Close navigation menu" onClick={() => setMenuOpen(false)} className="grid h-9 w-9 place-items-center rounded-md text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"><X className="h-5 w-5"/></button>
            </div>

            <nav aria-label="Workspace navigation" className="flex flex-col gap-1 px-4 py-6">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.href === '/results' ? isReportPage : item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                return (
                  <Link key={item.label} href={item.href} onClick={() => setMenuOpen(false)} aria-current={active ? 'page' : undefined}
                    className={`flex min-h-14 items-center gap-4 rounded-lg px-4 font-body text-body-md font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${active ? 'bg-[#171717] text-white' : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'}`}>
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true"/>{item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-auto p-5">
              <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4">
                <div className="mb-2 flex items-center gap-2 text-on-surface"><CircleHelp className="h-4 w-4 text-primary"/><span className="font-headline text-title-md">API Contract</span></div>
                <p className="font-body text-body-sm leading-relaxed text-on-surface-variant">FastAPI client contract</p>
                <code className="mt-1 block break-all font-label text-[11px] text-on-surface-variant">src/lib/api/client.ts</code>
                <div className="mt-3 flex items-center gap-2 border-t border-outline-variant pt-3 font-label text-[10px] uppercase tracking-wide text-outline"><span className="h-1.5 w-1.5 rounded-full bg-warning"/>{' '}API connection depends on NEXT_PUBLIC_API_BASE_URL</div>
              </div>
              <p className="mt-4 text-center font-label text-[10px] uppercase tracking-wider text-outline">Vibelytics · Build with confidence</p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
