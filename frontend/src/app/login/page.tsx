import { useTranslations } from 'next-intl';
import { AmbientAura } from '@/components/ambient-aura';
import { GLASS } from '@/components/glass';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { PublicHeader } from '@/components/public-header';
import { LoginForm } from '@/features/login/login-form';
import { safeNext } from '@/lib/api/browser';

type LoginPageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next } = await searchParams;
  return <LoginScreen next={safeNext(typeof next === 'string' ? next : undefined)} />;
}

function LoginScreen({ next }: { next: string }) {
  const t = useTranslations('Login');

  return (
    <div className="relative isolate min-h-dvh">
      <AmbientAura calm />
      <PublicHeader prompt={t('noAccount')} actionLabel={t('signup')} actionHref="/signup" />
      <main className="mx-auto w-[28.75rem] max-w-full px-4 pt-8 pb-16 sm:px-0 sm:pt-[4.625rem]">
        <GlassCard {...GLASS} live className="rounded-card p-6 sm:p-9">
          <h1 className="mb-[1.125rem] font-title text-[1.875rem] leading-9 font-bold">{t('title')}</h1>
          <LoginForm next={next} />
        </GlassCard>
      </main>
    </div>
  );
}
