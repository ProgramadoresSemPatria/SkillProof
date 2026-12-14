'use client';

import { useTranslations } from 'next-intl';
import { type ComponentProps, useId } from 'react';
import { openGithubTab } from '@/lib/github';

/** "Conectar GitHub": abre o OAuth numa aba nova e mantém a pessoa na plataforma; sem aba, navega como um link. */
export function GithubConnectLink({ href, ...props }: ComponentProps<'a'> & { href: string }) {
  const t = useTranslations('Dashboard.github');
  const hintId = useId();

  return (
    <>
      <a
        href={href}
        aria-describedby={hintId}
        {...props}
        onClick={(event) => {
          if (openGithubTab(href)) {
            event.preventDefault();
          }
        }}
      />
      <span id={hintId} className="sr-only">
        {t('opensInNewTab')}
      </span>
    </>
  );
}
