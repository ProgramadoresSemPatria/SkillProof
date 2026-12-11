'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { browserApi } from '@/lib/api/browser';
import type { Schemas } from '@/lib/api/client';

type AnalysisState = Schemas['AnalysisState'];

/** De quanto em quanto tempo a tela consulta a análise enquanto ela roda. */
export const ANALYSIS_POLL_MS = 3000;

const DASHBOARD_HREF = '/dashboard';
const DEFENSE_HREF = '/attempt/defense';
const CHALLENGE_HREF = '/attempt/challenge';
const RESULT_HREF = '/attempt/result';
const SHORT_SHA_LENGTH = 7;
/** Posição da revisão pela IA na lista de etapas, a única que mostra "em andamento". */
const REVIEW_STEP_INDEX = 1;

type StepTone = 'done' | 'running' | 'failed' | 'waiting';

/** Etapas derivadas do `status`: o contrato não traz o andamento de cada uma (ver handoff). */
function stepTones(status: AnalysisState['status']): StepTone[] {
  if (status === 'RUNNING') {
    return ['done', 'running', 'waiting'];
  }
  if (status === 'PAUSED') {
    return ['done', 'failed', 'waiting'];
  }
  return ['done', 'done', 'done'];
}

/** Próxima tela com a análise pronta, pelo `outcome` do desafio; `null` enquanto a análise não terminou. */
function doneTarget(state: AnalysisState): string | null {
  if (state.status !== 'DONE') {
    return null;
  }
  switch (state.result?.outcome) {
    // 1ª reprovação (ATT-06): o desafio mostra a tela de refazer.
    case 'RETRY_AVAILABLE':
      return CHALLENGE_HREF;
    // 2ª reprovação (ATT-07): a tentativa terminou e o resultado mostra o motivo.
    case 'ATTEMPT_FAILED':
      return RESULT_HREF;
    // Aprovado, ou sem resultado no corpo: a defesa está liberada.
    default:
      return DEFENSE_HREF;
  }
}

function StepIcon({ tone }: { tone: StepTone }) {
  const base = 'inline-flex size-6 shrink-0 items-center justify-center rounded-full border text-caption font-bold';
  switch (tone) {
    case 'done':
      return (
        <span aria-hidden className={`${base} border-pass-border bg-pass-bg text-pass`}>
          ✓
        </span>
      );
    case 'running':
      return <span aria-hidden className={`${base} animate-spin border-purple border-t-transparent`} />;
    case 'failed':
      return (
        <span aria-hidden className={`${base} border-fail-border bg-fail-bg text-fail`}>
          ✕
        </span>
      );
    default:
      return <span aria-hidden className={`${base} border-card-border`} />;
  }
}

/**
 * Acompanha a análise do código (ATT-09, REV-01): analisando ou pausada por problema técnico.
 * O estado é do servidor; o web só consulta e mostra. Com a análise pronta, segue pelo `outcome` do desafio.
 */
export function Analysis() {
  const t = useTranslations('Analysis');
  const router = useRouter();
  const [state, setState] = useState<AnalysisState | null>(null);
  const [failed, setFailed] = useState(false);
  // Só a consulta mais recente muda a tela, ou uma resposta velha desfaz um estado novo.
  const latestLoad = useRef(0);
  const [polls, setPolls] = useState(0);

  const load = useCallback(
    async (background = false) => {
      const id = ++latestLoad.current;
      if (!background) {
        setFailed(false);
      }
      try {
        const { data, response } = await browserApi().GET('/v1/attempts/current/analysis');
        if (id !== latestLoad.current) {
          return;
        }
        // Sem tentativa ativa (404) ou com a etapa fora de vez (409), o dashboard mostra a situação.
        if (response.status === 404 || response.status === 409) {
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

  // Também consulta com a análise pausada: o admin retoma a tentativa e a tela precisa seguir sozinha.
  const polling = state !== null && state.status !== 'DONE';
  useEffect(() => {
    if (!polling) {
      return;
    }
    const timer = setTimeout(() => {
      void load(true).finally(() => setPolls((count) => count + 1));
    }, ANALYSIS_POLL_MS);
    return () => clearTimeout(timer);
  }, [polling, state, polls, load]);

  // Com a análise pronta, o `outcome` decide entre defesa, refazer o desafio ou resultado.
  const target = state ? doneTarget(state) : null;
  const done = target !== null;
  useEffect(() => {
    if (target) {
      router.replace(target);
    }
  }, [target, router]);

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

  if (!state || done) {
    return (
      <p role="status" className="text-small text-fg-muted">
        {t('loading')}
      </p>
    );
  }

  const paused = state.status === 'PAUSED';
  const tones = stepTones(state.status);
  const sha = state.finalSha?.slice(0, SHORT_SHA_LENGTH);
  const labels = [
    sha ? t('steps.collectedSha', { sha }) : t('steps.collected'),
    t('steps.review'),
    t('steps.questions'),
  ];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-small text-fg-muted">{t('eyebrow')}</p>
        <h1 className="mt-1 font-title text-title-2 leading-tight font-bold">{t('pageTitle')}</h1>
      </header>

      <section className="max-w-2xl rounded-card border border-card-border bg-card p-7">
        {paused ? (
          <span className="mb-4 inline-flex h-7 items-center rounded-full bg-warn-bg px-3 text-caption font-bold text-warn">
            {t('paused.badge')}
          </span>
        ) : null}
        <h2 className="font-title text-title-2 leading-tight font-bold">
          {paused ? t('paused.title') : t('running.title')}
        </h2>
        <p className="mt-3 text-small text-fg-muted">{paused ? t('paused.body') : t('running.body')}</p>

        <ul className="mt-5 flex flex-col gap-4 border-t border-line pt-5 text-small">
          {labels.map((label, index) => (
            <li
              key={label}
              data-tone={tones[index]}
              className={`flex items-center gap-3 ${tones[index] === 'waiting' ? 'text-fg-subtle' : ''}`}
            >
              <StepIcon tone={tones[index]!} />
              <span className="flex-1">{label}</span>
              {index === REVIEW_STEP_INDEX && !paused ? (
                <span role="status" className="text-purple">
                  {t('steps.inProgress')}
                </span>
              ) : null}
            </li>
          ))}
        </ul>

        {paused ? (
          <p className="mt-5 rounded-control border border-card-border bg-info p-4 text-small text-info-fg">
            {t('paused.notice')}
          </p>
        ) : null}
      </section>
    </div>
  );
}
