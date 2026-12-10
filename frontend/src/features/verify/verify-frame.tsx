import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Logo } from '@/components/logo';
import { CodeForm } from './code-form';

/**
 * Moldura da verificação pública (tela 10, estados 21-24): topo com a logo e
 * "Conferir outro código", que abre o campo do código, sem o menu das telas logadas.
 */
export function VerifyFrame({ children, footer = false }: { children: ReactNode; footer?: boolean }) {
  const t = useTranslations('Verify');

  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-line px-4 py-4 sm:px-12">
        <Link href="/">
          <Logo className="text-title-3" />
        </Link>
        <details className="relative">
          <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-control border border-card-border bg-card px-4 py-2.5 text-small font-semibold whitespace-nowrap text-fg transition-colors hover:bg-option [&::-webkit-details-marker]:hidden">
            {t('checkAnother')}
          </summary>
          <div className="absolute right-0 z-10 mt-2 w-[26rem] max-w-[calc(100vw-2rem)] rounded-card border border-card-border bg-card p-4 shadow-lg">
            <CodeForm />
          </div>
        </details>
      </header>
      {children}
      {footer && (
        <footer className="mx-auto flex w-[75rem] max-w-full flex-col items-start gap-2 border-t border-line px-6 pt-8 pb-20 text-caption text-fg-subtle sm:flex-row sm:items-center sm:justify-between sm:pb-8">
          <Logo className="text-body" />
          <span>{t('footer')}</span>
        </footer>
      )}
    </>
  );
}
