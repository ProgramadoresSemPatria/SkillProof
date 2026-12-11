'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CARD, SECONDARY_BUTTON } from '@/features/challenge/styles';
import { browserApi } from '@/lib/api/browser';
import type { Schemas } from '@/lib/api/client';
import { CertificateView } from './certificate-view';

type MyCertificate = Schemas['MyCertificate'];

const DASHBOARD_HREF = '/dashboard';
const NOT_FOUND = 'CERTIFICATE_NOT_FOUND';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'failed' }
  | { kind: 'empty' }
  | { kind: 'ready'; certificate: MyCertificate };

/** Certificado do candidato (CERT-04, estado 17): detalhes, PDF e link de verificação. */
export function Certificate() {
  const t = useTranslations('Certificate');
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  // Só a consulta mais recente muda a tela, ou uma resposta velha desfaz um estado novo.
  const latestLoad = useRef(0);

  const load = useCallback(async () => {
    const id = ++latestLoad.current;
    setState({ kind: 'loading' });
    let next: LoadState = { kind: 'failed' };
    try {
      const { data, error } = await browserApi().GET('/v1/certificates/mine');
      if (data) {
        next = { kind: 'ready', certificate: data };
      } else if (error?.code === NOT_FOUND) {
        next = { kind: 'empty' };
      }
    } catch {
      // fica como falha
    }
    if (id === latestLoad.current) {
      setState(next);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial dos dados da tela
    void load();
  }, [load]);

  if (state.kind === 'loading') {
    return (
      <p role="status" className="text-small text-fg-muted">
        {t('loading')}
      </p>
    );
  }

  if (state.kind === 'failed') {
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

  if (state.kind === 'empty') {
    return (
      <section className={`${CARD} max-w-2xl`}>
        <h2 className="font-title text-title-3 font-bold">{t('empty.title')}</h2>
        <p className="mt-2 text-small text-fg-muted">{t('empty.body')}</p>
        <Link href={DASHBOARD_HREF} className={`${SECONDARY_BUTTON} mt-5`}>
          {t('empty.backToPanel')}
        </Link>
      </section>
    );
  }

  return <CertificateView certificate={state.certificate} />;
}
