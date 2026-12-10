import { useTranslations } from 'next-intl';
import { AppShell } from '@/components/app-shell';
import { Dashboard } from '@/features/dashboard/dashboard';

type DashboardPageProps = {
  searchParams: Promise<{ github?: string | string[]; code?: string | string[] }>;
};

function single(value: string | string[] | undefined) {
  return typeof value === 'string' ? value : undefined;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const { github, code } = await searchParams;
  const status = single(github);
  const result =
    status === 'connected' || status === 'error'
      ? ({ status, code: single(code) } as const)
      : undefined;
  return <DashboardScreen github={result} />;
}

function DashboardScreen({ github }: { github?: { status: 'connected' | 'error'; code?: string } }) {
  const t = useTranslations('Dashboard');

  return (
    <AppShell>
      <h1 className="mb-6 font-title text-title-2 leading-tight font-bold">{t('title')}</h1>
      <Dashboard github={github} />
    </AppShell>
  );
}
