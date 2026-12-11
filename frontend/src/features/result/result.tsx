'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { browserApi } from '@/lib/api/browser';
import type { Schemas } from '@/lib/api/client';
import { ResultView } from './result-view';

type ResultState = Schemas['ResultState'];

/** De quanto em quanto tempo a tela consulta o resultado enquanto ele não sai (`PENDING`). */
export const RESULT_POLL_MS = 3000;

const DASHBOARD_HREF = '/dashboard';

/**
 * Resultado consolidado da tentativa (RES-04): aprovado ou reprovado, com a nota de cada etapa.
 * As notas, os pesos e a carência são da API; o web só mostra.
 */
export function Result() {
  const t = useTranslations('Result');
  const router = useRouter();
  const [state, setState] = useState<ResultState | null>(null);
  const [failed, setFailed] = useState(false);
  const [polls, setPolls] = useState(0);
  // Só a consulta mais recente muda a tela, ou uma resposta velha desfaz um estado novo.
  const latestLoad = useRef(0);

  const load = useCallback(
    async (background = false) => {
      const id = ++latestLoad.current;
      if (!background) {
        setFailed(false);
      }
      try {
        const { data, response } = await browserApi().GET('/v1/attempts/current/result');
        if (id !== latestLoad.current) {
          return;
        }
        // Sem tentativa ativa nem encerrada (404), o dashboard mostra a situação.
        if (response.status === 404) {
          router.replace(DASHBOARD_HREF);
          return;
        }
        if (data) {
          setState(data);
          return;
        }
      } catch {
        // cai abaixo
      }
      if (!background && id === latestLoad.current) {
        setFailed(true);
      }
    },
    [router],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial dos dados da tela
    void load();
  }, [load]);

  // Aprovada sem certificado: a emissão é um job à parte (CERT-01), então a tela segue consultando até ele sair.
  const pending = state?.status === 'PENDING' || (state?.status === 'APPROVED' && state.certificate === null);
  useEffect(() => {
    if (!pending) {
      return;
    }
    const timer = setTimeout(() => {
      void load(true).finally(() => setPolls((count) => count + 1));
    }, RESULT_POLL_MS);
    return () => clearTimeout(timer);
  }, [pending, state, polls, load]);

  if (failed) {
    return (
      <div role="alert" className="flex items-center gap-4 text-small text-fail">
        {t('loadError')}
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-control border border-card-border px-4 py-2 font-semibold text-fg hover:bg-option"
        >
          {t('retry')}
        </button>
      </div>
    );
  }

  if (!state) {
    return (
      <p role="status" className="text-small text-fg-muted">
        {t('loading')}
      </p>
    );
  }

  if (state.status === 'PENDING') {
    return (
      <p role="status" className="text-small text-fg-muted">
        {t('pending')}
      </p>
    );
  }

  return <ResultView state={state} />;
}
