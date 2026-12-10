'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { browserApi } from '@/lib/api/browser';
import { notifyError } from '@/lib/notify';
import { LogoutIcon } from './icons';

/**
 * Botão "Sair" do rodapé do menu lateral. Chama `POST /v1/auth/logout`, que revoga o refresh token
 * e limpa os cookies, e só então leva ao login: se a API falhar, a pessoa continua logada e vê o erro.
 */
export function LogoutButton() {
  const t = useTranslations('Shell');
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onClick() {
    if (pending) {
      return;
    }
    setPending(true);
    try {
      const { response } = await browserApi().POST('/v1/auth/logout');
      if (response.ok) {
        router.push('/login');
        return;
      }
      notifyError(t('logoutError'));
    } catch {
      notifyError(t('logoutError'));
    }
    setPending(false);
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-small text-fg-muted transition-colors hover:bg-option hover:text-fg disabled:opacity-60"
    >
      <LogoutIcon className="size-5 shrink-0" />
      {t('logout')}
    </button>
  );
}
