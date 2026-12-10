import { useTranslations } from 'next-intl';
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
    <>
      <PublicHeader prompt={t('noAccount')} actionLabel={t('signup')} actionHref="/signup" />
      <main className="mx-auto w-[28.75rem] max-w-full pt-[4.625rem] pb-16">
        <section className="rounded-card border border-card-border bg-card p-9">
          <h1 className="mb-[1.125rem] font-title text-[1.875rem] leading-9 font-bold">{t('title')}</h1>
          <LoginForm next={next} />
        </section>
      </main>
    </>
  );
}
