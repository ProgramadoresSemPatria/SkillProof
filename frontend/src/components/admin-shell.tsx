'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Logo } from './logo';

const ATTEMPTS_HREF = '/admin';

/** Moldura do painel admin (design/exports/13-estados-18): só Tentativas, os alertas ficam no detalhe. */
export function AdminShell({ children }: { children: ReactNode }) {
  const t = useTranslations('Admin.shell');
  const pathname = usePathname();
  const current = pathname === ATTEMPTS_HREF || pathname.startsWith(`${ATTEMPTS_HREF}/`);

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-62 shrink-0 flex-col gap-8 border-r border-line bg-sidebar px-4 py-5">
        <Link href={ATTEMPTS_HREF} className="flex items-center gap-2 px-2">
          <Logo className="text-title-3" />
          <span className="rounded-control bg-purple-tag px-2 py-0.5 text-caption font-semibold text-lilac-soft">
            {t('badge')}
          </span>
        </Link>
        <nav aria-label={t('navLabel')}>
          <p className="mb-2 px-3 text-caption font-semibold tracking-wider text-fg-subtle uppercase">
            {t('section')}
          </p>
          <ul className="flex flex-col gap-1">
            <li>
              <Link
                href={ATTEMPTS_HREF}
                aria-current={current ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-control px-3 py-2.5 text-small transition-colors ${
                  current
                    ? 'bg-purple-soft font-semibold text-fg'
                    : 'text-fg-muted hover:bg-option hover:text-fg'
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-5 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
                </svg>
                {t('attempts')}
              </Link>
            </li>
          </ul>
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="h-17 shrink-0 border-b border-line" />
        <main className="flex-1 px-8 py-8">{children}</main>
      </div>
    </div>
  );
}
