'use client';

import { useId } from 'react';
import { useTranslations } from 'next-intl';
import { githubConnectHref } from '@/lib/github';
import { PRIMARY_BUTTON } from './styles';

/** O callback do OAuth devolve a pessoa ao desafio; a API reavalia ali os envios que esperavam o pipeline. */
const GITHUB_RECONNECT_HREF = githubConnectHref('/attempt/challenge');

/**
 * O GitHub recusou o token salvo (`githubTokenRevoked`, CHAL-06): enviar ou esperar não resolve, só reconectar.
 * O prazo segue correndo, então o aviso fica no topo da tela até a reconexão.
 */
export function GithubRevokedNotice() {
  const t = useTranslations('Challenge.githubRevoked');
  const titleId = useId();

  return (
    <div role="alert" aria-labelledby={titleId} className="flex flex-col gap-3 rounded-card border border-fail-border bg-fail-bg p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p id={titleId} className="text-small font-bold text-fail">
          {t('title')}
        </p>
        <p className="mt-1 text-small text-fg-muted">{t('body')}</p>
      </div>
      <a href={GITHUB_RECONNECT_HREF} className={`${PRIMARY_BUTTON} shrink-0`}>
        {t('reconnect')}
      </a>
    </div>
  );
}
