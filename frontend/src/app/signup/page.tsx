import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { AmbientAura } from '@/components/ambient-aura';
import { GLASS } from '@/components/glass';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { PublicHeader } from '@/components/public-header';
import { SignupForm } from '@/features/signup/signup-form';
import { safeNext } from '@/lib/api/browser';

type SignupPageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const { next } = await searchParams;
  return <SignupScreen next={safeNext(typeof next === 'string' ? next : undefined)} />;
}

function SignupScreen({ next }: { next: string }) {
  const t = useTranslations('Signup');

  const points = [
    { icon: <UserIcon />, title: t('aside.nameTitle'), body: t('aside.nameBody') },
    { icon: <BranchIcon />, title: t('aside.repoTitle'), body: t('aside.repoBody') },
    { icon: <AwardIcon />, title: t('aside.trackTitle'), body: t('aside.trackBody') },
  ];

  return (
    <div className="relative isolate min-h-dvh">
      <AmbientAura calm />
      <PublicHeader prompt={t('haveAccount')} actionLabel={t('login')} actionHref="/login" />
      <main className="mx-auto grid max-w-263 grid-cols-1 items-center gap-10 px-4 py-8 md:grid-cols-[28.75rem_1fr] md:gap-24 md:px-12 md:py-16">
        <GlassCard {...GLASS} live className="rounded-card p-6 sm:p-9">
          <h1 className="font-title text-[1.875rem] leading-9 font-bold">{t('title')}</h1>
          <p className="mt-5 mb-6 text-small text-fg-muted">{t('lead')}</p>
          <SignupForm next={next} />
        </GlassCard>
        <aside aria-label={t('aside.label')}>
          <p className="text-caption font-semibold tracking-widest text-fg-subtle uppercase">
            {t('aside.label')}
          </p>
          <ul className="mt-6 flex flex-col gap-6">
            {points.map(({ icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-purple-soft text-lilac">
                  {icon}
                </span>
                <div>
                  <p className="text-small font-bold">{title}</p>
                  <p className="text-[0.8125rem] leading-5 text-fg-muted">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </main>
    </div>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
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

function UserIcon() {
  return (
    <Icon>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </Icon>
  );
}

function BranchIcon() {
  return (
    <Icon>
      <circle cx="6" cy="5" r="2" />
      <circle cx="6" cy="19" r="2" />
      <circle cx="18" cy="9" r="2" />
      <path d="M6 7v10M18 11c0 4-6 3-12 6" />
    </Icon>
  );
}

function AwardIcon() {
  return (
    <Icon>
      <circle cx="12" cy="9" r="5" />
      <path d="m9 13.5-1.5 7L12 18l4.5 2.5-1.5-7" />
    </Icon>
  );
}
