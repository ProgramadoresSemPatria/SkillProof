import { useTranslations } from 'next-intl';
import { Logo } from '@/components/logo';

export default function HomePage() {
  const t = useTranslations('Home');

  return (
    <main className="mx-auto max-w-6xl px-6 py-12 sm:px-16 sm:py-24">
      <Logo className="text-title-3" />
      <h1 className="mt-12 max-w-3xl font-title text-title-1 font-bold sm:mt-16 sm:text-display">{t('title')}</h1>
      <p className="mt-8 max-w-2xl text-fg-muted">{t('lead')}</p>
    </main>
  );
}
