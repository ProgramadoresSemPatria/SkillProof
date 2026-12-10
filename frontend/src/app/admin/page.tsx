import { Suspense } from 'react';
import { useTranslations } from 'next-intl';
import { AdminShell } from '@/components/admin-shell';
import { AttemptsList } from '@/features/admin/attempts-list';

export default function AdminPage() {
  const t = useTranslations('Admin');

  return (
    <AdminShell>
      <p className="text-small text-fg-subtle">{t('breadcrumb')}</p>
      <h1 className="mb-6 font-title text-title-2 leading-tight font-bold">{t('title')}</h1>
      {/* `useSearchParams` exige Suspense para a página poder ser pré-renderizada. */}
      <Suspense>
        <AttemptsList />
      </Suspense>
    </AdminShell>
  );
}
