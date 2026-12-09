import { useTranslations } from 'next-intl';
import { Logo } from '@/components/logo';

export default function HomePage() {
  const t = useTranslations('Home');

  return (
    <main className="mx-auto max-w-6xl px-16 py-24">
      <Logo className="text-title-3" />
      <h1 className="mt-16 max-w-3xl font-title text-display font-bold">{t('title')}</h1>
      <p className="mt-8 max-w-2xl text-fg-muted">{t('lead')}</p>
    </main>
  );
}
