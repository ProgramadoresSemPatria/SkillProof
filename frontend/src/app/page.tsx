import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Logo } from '@/components/logo';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '@/features/challenge/styles';
import { CodeForm } from '@/features/verify/code-form';

export default function HomePage() {
  const t = useTranslations('Home');

  return (
    <main className="mx-auto max-w-6xl px-6 py-12 sm:px-16 sm:py-24">
      <Logo className="text-title-3" />
      <h1 className="mt-12 max-w-3xl font-title text-title-1 font-bold sm:mt-16 sm:text-display">{t('title')}</h1>
      <p className="mt-8 max-w-2xl text-fg-muted">{t('lead')}</p>
      <div className="mt-10 flex flex-wrap items-start gap-3">
        <Link href="/signup" className={PRIMARY_BUTTON}>
          {t('actions.signup')}
          <span aria-hidden="true">→</span>
        </Link>
        <Link href="/login" className={SECONDARY_BUTTON}>
          {t('actions.login')}
        </Link>
        {/* Não há rota /verify sem código: o botão abre o mesmo campo da página de verificação. */}
        <details className="w-full sm:w-auto">
          <summary className={`${SECONDARY_BUTTON} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
            {t('actions.verify')}
          </summary>
          <div className="mt-3 w-[26rem] max-w-full">
            <CodeForm />
          </div>
        </details>
      </div>
    </main>
  );
}
