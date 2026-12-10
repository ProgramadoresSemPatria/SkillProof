'use client';

import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { CodeForm } from './code-form';

/** "Certificado não encontrado" (estado 24, VER-04): repete o código pedido e oferece conferir outro. */
export function NotFoundCard() {
  const t = useTranslations('Verify.notFound');
  const params = useParams<{ code?: string }>();
  const code = params?.code ?? '';

  return (
    <main className="mx-auto w-[38.75rem] max-w-full px-4 pt-10 pb-16 sm:px-6 sm:pt-20">
      <section className="rounded-card border border-card-border bg-card p-6 sm:p-9">
        <span className="flex size-[3.25rem] items-center justify-center rounded-option bg-chip text-fg-muted">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            className="size-6"
            aria-hidden="true"
            focusable="false"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </span>
        <h1 className="mt-6 font-title text-title-2 leading-tight font-bold">{t('title')}</h1>
        {code && (
          <p className="mt-4 text-small text-fg-muted">
            {t.rich('body', { code, mono: (chunks) => <code className="ml-1 font-mono text-fg">{chunks}</code> })}
          </p>
        )}
        <p className="mt-4 text-small text-fg-muted">{t('hint')}</p>
        <div className="mt-6">
          <CodeForm defaultCode={code} />
        </div>
      </section>
    </main>
  );
}
