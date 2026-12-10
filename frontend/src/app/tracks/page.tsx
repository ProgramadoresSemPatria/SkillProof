import { useTranslations } from 'next-intl';
import { AppShell } from '@/components/app-shell';
import { Tracks } from '@/features/tracks/tracks';

export default function TracksPage() {
  const t = useTranslations('Tracks');

  return (
    <AppShell>
      <h1 className="font-title text-title-2 leading-tight font-bold">{t('title')}</h1>
      <p className="mt-3 mb-6 text-small text-fg-muted">{t('lead')}</p>
      <Tracks />
    </AppShell>
  );
}
