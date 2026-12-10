'use client';

import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { PRIMARY_BUTTON } from '@/features/challenge/styles';

/** A API falhou ou está fora do ar: a página não confunde isso com "não encontrado". */
export default function VerifyError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations('Verify.error');

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto w-[38.75rem] max-w-full px-6 pt-20 pb-16">
      <section role="alert" className="rounded-card border border-card-border bg-card p-9">
        <h1 className="font-title text-title-3 font-bold">{t('title')}</h1>
        <p className="mt-3 text-small text-fg-muted">{t('body')}</p>
        <button type="button" onClick={retry} className={`${PRIMARY_BUTTON} mt-6`}>
          {t('retry')}
        </button>
      </section>
    </main>
  );
}
