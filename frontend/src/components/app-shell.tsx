'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Logo } from './logo';
import { ShellFrame } from './shell-frame';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'home', icon: HomeIcon },
  { href: '/tracks', label: 'tracks', icon: GridIcon },
  { href: '/certificate', label: 'certificates', icon: AwardIcon },
] as const;

/** Moldura das telas logadas: menu lateral e barra do topo do redesenho (design/exports/), em `ShellFrame`. */
export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations('Shell');
  const pathname = usePathname();

  return (
    <ShellFrame
      brand={
        <Link href="/dashboard" className="px-2">
          <Logo className="text-title-3" />
        </Link>
      }
      nav={
        <nav aria-label={t('navLabel')}>
          <ul className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const current = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={current ? 'page' : undefined}
                    className={`flex items-center gap-3 rounded-control px-3 py-2.5 text-small transition-colors ${
                      current
                        ? 'bg-purple-soft font-semibold text-fg'
                        : 'text-fg-muted hover:bg-option hover:text-fg'
                    }`}
                  >
                    <Icon />
                    {t(label)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      }
    >
      {children}
    </ShellFrame>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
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
      {children}
    </svg>
  );
}

function HomeIcon() {
  return (
    <Icon>
      <path d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z" />
    </Icon>
  );
}

function GridIcon() {
  return (
    <Icon>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" />
    </Icon>
  );
}

function AwardIcon() {
  return (
    <Icon>
      <circle cx="12" cy="9" r="5" />
      <path d="m9 13.5-1.5 6.5L12 18l4.5 2-1.5-6.5" />
    </Icon>
  );
}
