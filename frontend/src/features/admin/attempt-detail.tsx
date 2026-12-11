'use client';

import Link from 'next/link';
import { useFormatter, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { browserApi } from '@/lib/api/browser';
import type { Schemas } from '@/lib/api/client';
import { notifyError } from '@/lib/notify';
import { RevokeDialog } from './revoke-dialog';
import { StatusBadge } from './status-badge';

type Detail = Schemas['AdminAttemptDetail'];
type LoadState = 'loading' | 'ready' | 'forbidden' | 'notFound' | 'failed';

/** Mensagem de cada estado de carga que não é a tela pronta. */
const LOAD_MESSAGES: Record<Exclude<LoadState, 'loading' | 'ready'>, string> = {
  forbidden: 'forbidden',
  notFound: 'detail.notFound',
  failed: 'loadError',
};
type SignalSummary = Detail['signals']['summary'][number];

const ADMIN_HREF = '/admin';

const SCORES = ['theory', 'challenge', 'defense', 'final'] as const;

const actionClass =
  'inline-flex h-11 items-center gap-2 rounded-control border border-card-border bg-card px-4 text-small font-bold transition-colors hover:bg-option disabled:opacity-60';

/** Detalhe da tentativa (ADM-02) com as ações do admin: retomar, zerar carência e revogar (ADM-03, ADM-04). */
export function AttemptDetail({ id }: { id: string }) {
  const t = useTranslations('Admin');
  const format = useFormatter();
  const [data, setData] = useState<Detail | null>(null);
  const [state, setState] = useState<LoadState>('loading');
  const [pending, setPending] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [revokeError, setRevokeError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { data: detail, response } = await browserApi().GET('/v1/admin/attempts/{id}', {
        params: { path: { id } },
      });
      if (detail) {
        setData(detail);
        setState('ready');
      } else if (response.status === 403) {
        setState('forbidden');
      } else {
        setState(response.status === 404 ? 'notFound' : 'failed');
      }
    } catch {
      setState('failed');
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial dos dados da tela
    void load();
  }, [load]);

  /** Roda uma ação do admin; em caso de sucesso recarrega, porque o estado mudou no servidor. */
  async function run(action: () => Promise<{ response: Response }>) {
    if (pending) {
      return;
    }
    setPending(true);
    try {
      const { response } = await action();
      if (!response.ok) {
        notifyError(t('actions.error'));
      }
      // Mesmo numa recusa (ex.: 409) o estado real pode ser outro; vale reler.
      await load();
    } catch {
      notifyError(t('actions.error'));
    } finally {
      setPending(false);
    }
  }

  async function revoke(reason: string) {
    if (!data?.certificate || pending) {
      return;
    }
    setPending(true);
    setRevokeError(null);
    try {
      const { response, error } = await browserApi().POST('/v1/admin/certificates/{code}/revoke', {
        params: { path: { code: data.certificate.code } },
        body: { reason },
      });
      if (response.ok) {
        setRevoking(false);
        await load();
      } else if (error?.code === 'ALREADY_REVOKED') {
        // Outro admin revogou antes: o modal não tem mais o que fazer e a tela atrás está desatualizada.
        setRevoking(false);
        notifyError(t('revoke.alreadyRevoked'));
        await load();
      } else {
        setRevokeError(error?.code ?? 'UNKNOWN');
      }
    } catch {
      setRevokeError('UNKNOWN');
    } finally {
      setPending(false);
    }
  }

  if (state === 'loading') {
    return (
      <p role="status" className="text-small text-fg-muted">
        {t('loading')}
      </p>
    );
  }
  if (state !== 'ready') {
    return (
      <div role="alert" className="flex items-center gap-4 text-small text-fail">
        {t(LOAD_MESSAGES[state])}
        {state === 'failed' ? (
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-control border border-card-border px-4 py-2 font-semibold text-fg hover:bg-option"
          >
            {t('retry')}
          </button>
        ) : null}
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const time = (iso: string) => format.dateTime(new Date(iso), { hour: '2-digit', minute: '2-digit' });
  const cooldownActive = data.user.cooldownUntil !== null && new Date(data.user.cooldownUntil) > new Date();
  const canRevoke = data.certificate?.status === 'VALID';

  function signalDescription(item: SignalSummary) {
    if (item.kind === 'CONCENTRATED_COMMIT') {
      return t('signals.commitShare', { percent: Number(item.detail?.commitSharePercent ?? 0) });
    }
    const times = t('signals.times', { count: item.count });
    if (item.refs.length === 0 || item.stage === 'CHALLENGE') {
      return times;
    }
    const refs = format.list(item.refs.map(String), { type: 'conjunction' });
    return `${times}, ${t(`signals.refs.${item.stage}`, { refs })}`;
  }

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label={t('detail.breadcrumb')} className="text-small text-fg-subtle">
        <Link href={ADMIN_HREF} className="hover:text-fg">
          {t('detail.attempts')}
        </Link>{' '}
        / {data.user.name}
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-title text-title-2 leading-tight font-bold">{data.user.name}</h1>
            <StatusBadge status={data.status} />
          </div>
          <p className="mt-2 flex items-center gap-3 text-small">
            <span className="font-semibold text-lilac">{t(`tracks.${data.track}`)}</span>
            {data.certificate ? (
              <span className="font-mono text-fg-subtle">{data.certificate.code}</span>
            ) : null}
          </p>
          <p className="mt-1 text-caption text-fg-subtle">{data.user.email}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {data.status === 'PAUSED' ? (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                void run(async () => {
                  const result = await browserApi().POST('/v1/admin/attempts/{id}/resume', {
                    params: { path: { id } },
                  });
                  if (result.data) {
                    setData(result.data);
                  }
                  return result;
                })
              }
              className={actionClass}
            >
              {t('actions.resume')}
            </button>
          ) : null}
          {cooldownActive ? (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                void run(() =>
                  browserApi().POST('/v1/admin/users/{id}/reset-cooldown', {
                    params: { path: { id: data.user.id } },
                  }),
                )
              }
              className={actionClass}
            >
              {t('actions.resetCooldown')}
            </button>
          ) : null}
          {canRevoke ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setRevokeError(null);
                setRevoking(true);
              }}
              className="inline-flex h-11 items-center rounded-control border border-fail-border bg-fail-bg px-4 text-small font-bold text-fail transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {t('actions.revoke')}
            </button>
          ) : null}
        </div>
      </div>

      {data.certificate?.status === 'REVOKED' ? (
        <p className="rounded-card border border-fail-border bg-fail-bg p-4 text-small text-fail">
          {t('detail.revoked', { reason: data.certificate.revokeReason ?? '' })}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="signals-title" className="rounded-card border border-card-border bg-card p-6">
            <div className="flex items-center justify-between">
              <h2 id="signals-title" className="font-title text-title-3 font-bold">
                {t('signals.title')}
              </h2>
              {data.signals.items.length > 0 ? (
                <span className="rounded-full border border-warn-border bg-warn-bg px-2.5 py-0.5 text-caption font-semibold text-warn">
                  {t('list.signalCount', { count: data.signals.items.length })}
                </span>
              ) : null}
            </div>
            <p className="mt-2 text-small text-fg-subtle">{t('signals.note')}</p>
            {data.signals.summary.length === 0 ? (
              <p className="mt-4 text-small text-fg-muted">{t('signals.empty')}</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {data.signals.summary.map((item) => (
                  <li key={`${item.kind}-${item.stage}`} className="rounded-option bg-option px-4 py-3">
                    <p className="text-small font-bold">
                      {t(`signals.kinds.${item.kind}`, { stage: t(`signals.during.${item.stage}`) })}
                    </p>
                    <p className="text-caption text-fg-muted">{signalDescription(item)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="alerts-title" className="rounded-card border border-card-border bg-card p-6">
            <h2 id="alerts-title" className="font-title text-title-3 font-bold">
              {t('alerts.title')}
            </h2>
            {data.alerts.length === 0 ? (
              <p className="mt-4 text-small text-fg-muted">{t('alerts.empty')}</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {data.alerts.map((alert) => (
                  <li key={alert.id} className="rounded-option bg-option px-4 py-3">
                    <p className="text-small font-bold">{t(`alerts.kinds.${alert.kind}`)}</p>
                    <p className="text-caption text-fg-muted">{alert.message}</p>
                    <p className="text-caption text-fg-subtle">
                      {alert.resolvedAt
                        ? t('alerts.resolved', { opened: time(alert.createdAt), resolved: time(alert.resolvedAt) })
                        : t('alerts.open', { opened: time(alert.createdAt) })}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section aria-labelledby="scores-title" className="h-fit rounded-card border border-card-border bg-card p-6">
          <h2 id="scores-title" className="font-title text-title-3 font-bold">
            {t('scores.title')}
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            {SCORES.map((key) => (
              <div key={key} className="rounded-option border border-card-border bg-option p-4">
                <dt className="text-caption text-fg-muted">{t(`scores.${key}`)}</dt>
                <dd className={`font-title text-title-2 font-bold ${key === 'final' ? 'text-pass' : ''}`}>
                  {data.scores[key] ?? '–'}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {revoking && data.certificate ? (
        <RevokeDialog
          code={data.certificate.code}
          candidate={data.user.name}
          track={t(`tracks.${data.track}`)}
          pending={pending}
          error={revokeError}
          onConfirm={(reason) => void revoke(reason)}
          onCancel={() => setRevoking(false)}
        />
      ) : null}
    </div>
  );
}
