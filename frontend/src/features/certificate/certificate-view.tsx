'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { Logo } from '@/components/logo';
import { CARD, PRIMARY_BUTTON } from '@/features/challenge/styles';
import { browserApi } from '@/lib/api/browser';
import type { Schemas } from '@/lib/api/client';
import { linkedInAddToProfileUrl, linkedInCertificationName } from './linkedin';

type MyCertificate = Schemas['MyCertificate'];
type CertificateStatus = MyCertificate['status'];

/**
 * Quanto tempo o endereço temporário do arquivo baixado continua valendo depois do clique. Revogar na hora
 * pode cortar o download em alguns navegadores; não é prazo de negócio, por isso não vem do config.
 */
const DOWNLOAD_URL_TTL_MS = 10_000;

/** Tipo de mídia do JWT (RFC 7519, seção 10.3.1). */
const JWT_MEDIA_TYPE = 'application/jwt';

const NOT_EXPORTABLE = 'CERTIFICATE_NOT_EXPORTABLE';

/** Valores de `details.status` do 409 `CERTIFICATE_NOT_EXPORTABLE` que têm mensagem própria (P3-05). */
const NOT_EXPORTABLE_STATUSES = ['REVOKED', 'EXPIRED', 'INVALID_SIGNATURE'] as const;
type NotExportableStatus = (typeof NOT_EXPORTABLE_STATUSES)[number];

const STATUS_TONE: Record<CertificateStatus, string> = {
  VALID: 'text-pass',
  REVOKED: 'text-fail',
  EXPIRED: 'text-warn',
};

/** Aviso em destaque acima do card quando o certificado não está válido (o status vem do `GET /v1/certificates/mine`). */
const STATUS_NOTE_TONE = {
  REVOKED: 'border-fail-border bg-fail-bg text-fail',
  EXPIRED: 'border-warn-border bg-warn-bg text-warn',
} as const;

/** Como o SECONDARY_BUTTON, com menos recuo lateral para "Copiar link de verificação" caber numa linha do painel. */
const ACTION_BUTTON =
  'inline-flex h-12 w-full items-center justify-center gap-2 rounded-control border border-card-border px-3 text-small font-bold transition-colors hover:bg-option disabled:opacity-50';

/** Ação que só vale com certificado Válido (LinkedIn e Open Badge), quando ele não está. */
const UNAVAILABLE_ACTION_BUTTON = `${ACTION_BUTTON} border-transparent bg-option text-fg-faint`;

/** Entrega o conteúdo ao navegador como um arquivo baixado. */
function saveFile(data: Blob, filename: string) {
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_URL_TTL_MS);
}

/** Baixa o PDF pela API (com a sessão renovada se preciso) e entrega ao navegador como arquivo. */
async function downloadPdf(code: string): Promise<boolean> {
  try {
    const { data } = await browserApi().GET('/v1/certificates/{code}/pdf', {
      params: { path: { code } },
      parseAs: 'blob',
    });
    if (!data) {
      return false;
    }
    saveFile(data, `skillproof-${code}.pdf`);
    return true;
  } catch {
    return false;
  }
}

type OpenBadgeResult = { kind: 'saved' } | { kind: 'notExportable'; status: NotExportableStatus } | { kind: 'failed' };

function notExportableStatus(details: Record<string, unknown> | undefined): NotExportableStatus | null {
  const status = details?.status;
  return NOT_EXPORTABLE_STATUSES.find((known) => known === status) ?? null;
}

/**
 * Pede a credencial Open Badges 3.0 (P3-02) e baixa o VC-JWT, que é a credencial verificável: o `credential`
 * da resposta é só o payload, sem assinatura.
 */
async function exportOpenBadge(code: string): Promise<OpenBadgeResult> {
  try {
    const { data, error } = await browserApi().GET('/v1/certificates/mine/openbadge');
    if (data) {
      saveFile(new Blob([data.jwt], { type: JWT_MEDIA_TYPE }), `skillproof-${code}.jwt`);
      return { kind: 'saved' };
    }
    const status = error?.code === NOT_EXPORTABLE ? notExportableStatus(error.details) : null;
    return status ? { kind: 'notExportable', status } : { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}

function DownloadPdfButton({ code }: { code: string }) {
  const t = useTranslations('Certificate.actions');
  const [status, setStatus] = useState<'idle' | 'downloading' | 'error'>('idle');

  async function download() {
    setStatus('downloading');
    setStatus((await downloadPdf(code)) ? 'idle' : 'error');
  }

  return (
    <>
      <button type="button" onClick={() => void download()} disabled={status === 'downloading'} className={`${PRIMARY_BUTTON} w-full`}>
        <DownloadIcon />
        {t('downloadPdf')}
      </button>
      {status === 'downloading' && (
        <span role="status" className="text-small text-fg-muted">
          {t('downloading')}
        </span>
      )}
      {status === 'error' && (
        <span role="alert" className="text-small text-fail">
          {t('downloadError')}
        </span>
      )}
    </>
  );
}

function CopyLinkButton({ url }: { url: string }) {
  const t = useTranslations('Certificate.actions');
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus('copied');
    } catch {
      setStatus('error');
    }
  }

  return (
    <>
      <button type="button" onClick={() => void copy()} className={ACTION_BUTTON}>
        <LinkIcon />
        {t('copyLink')}
      </button>
      {status !== 'idle' && (
        <span role="status" className={`text-small ${status === 'copied' ? 'text-pass' : 'text-fail'}`}>
          {status === 'copied' ? t('copied') : t('copyError')}
        </span>
      )}
    </>
  );
}

function Detail({ label, children, mono = false }: { label: string; children: ReactNode; mono?: boolean }) {
  return (
    <div>
      <dt className="text-caption text-fg-subtle">{label}</dt>
      <dd className={`mt-1 font-bold ${mono ? 'font-mono text-code' : 'text-small'}`}>{children}</dd>
    </div>
  );
}

function CertificateCard({ certificate }: { certificate: MyCertificate }) {
  const t = useTranslations('Certificate');
  const format = useFormatter();
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: 'short' });

  return (
    <section className="rounded-card border border-purple p-3">
      <div className={`${CARD} flex flex-col gap-8`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Logo className="text-body" />
          <span className="text-caption font-bold tracking-widest text-fg-subtle uppercase">{t('card.kind')}</span>
        </div>
        <div>
          <p className="text-small text-fg-muted">{t('card.certify')}</p>
          <h2 className="mt-3 font-title text-title-1 leading-tight font-bold break-words">{certificate.name}</h2>
          <p className="mt-4 max-w-2xl text-small text-fg-muted">{t('card.body')}</p>
          <p className="mt-3 font-title text-title-2 font-bold text-lilac">{t(`tracks.${certificate.track}`)}</p>
        </div>
        <dl className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-wrap gap-8">
            <Detail label={t('card.issued')}>{date(certificate.issuedAt)}</Detail>
            <Detail label={t('card.expires')}>{date(certificate.expiresAt)}</Detail>
            <Detail label={t('card.score')}>{t('card.scoreValue', { score: certificate.finalScore })}</Detail>
          </div>
          <Detail label={t('card.code')} mono>
            {certificate.code}
          </Detail>
        </dl>
      </div>
    </section>
  );
}

/**
 * "Adicionar ao LinkedIn" (SHARE-01): abre o formulário do LinkedIn com os dados do certificado na URL.
 * Só com certificado Válido (SHARE-03).
 */
function LinkedInAction({ certificate }: { certificate: MyCertificate }) {
  const t = useTranslations('Certificate');

  if (certificate.status !== 'VALID') {
    return (
      <button type="button" disabled className={UNAVAILABLE_ACTION_BUTTON}>
        <LinkedInIcon />
        {t('actions.linkedin')}
      </button>
    );
  }

  const name = linkedInCertificationName(t(`tracks.${certificate.track}`));

  return (
    <a href={linkedInAddToProfileUrl(certificate, name)} target="_blank" rel="noopener noreferrer" className={ACTION_BUTTON}>
      <LinkedInIcon />
      {t('actions.linkedin')}
    </a>
  );
}

/**
 * "Exportar Open Badge" (P3-02): baixa a credencial Open Badges 3.0 em VC-JWT. Desabilitado fora de Válido,
 * como o LinkedIn; o 409 `CERTIFICATE_NOT_EXPORTABLE` ainda chega com assinatura inválida ou status que mudou
 * com a tela aberta, e vira uma mensagem por status (P3-05).
 */
function OpenBadgeAction({ certificate }: { certificate: MyCertificate }) {
  const t = useTranslations('Certificate');
  const [state, setState] = useState<{ kind: 'idle' } | { kind: 'exporting' } | { kind: 'error'; message: string }>({
    kind: 'idle',
  });

  async function run() {
    setState({ kind: 'exporting' });
    const result = await exportOpenBadge(certificate.code);
    if (result.kind === 'saved') {
      setState({ kind: 'idle' });
    } else if (result.kind === 'notExportable') {
      setState({ kind: 'error', message: t(`openBadgeError.${result.status}`) });
    } else {
      setState({ kind: 'error', message: t('openBadgeError.generic') });
    }
  }

  const valid = certificate.status === 'VALID';

  return (
    <>
      <button
        type="button"
        onClick={() => void run()}
        disabled={!valid || state.kind === 'exporting'}
        className={valid ? ACTION_BUTTON : UNAVAILABLE_ACTION_BUTTON}
      >
        <BadgeIcon />
        {t('actions.openBadge')}
      </button>
      {state.kind === 'exporting' && (
        <span role="status" className="text-small text-fg-muted">
          {t('actions.exportingOpenBadge')}
        </span>
      )}
      {state.kind === 'error' && (
        <span role="alert" className="text-small text-fail">
          {state.message}
        </span>
      )}
    </>
  );
}

function ActionsPanel({ certificate }: { certificate: MyCertificate }) {
  const t = useTranslations('Certificate');
  return (
    <aside className={`${CARD} flex flex-col gap-3`}>
      <h2 className="mb-2 font-title text-title-3 font-bold">{t('actions.title')}</h2>
      <DownloadPdfButton code={certificate.code} />
      <CopyLinkButton url={certificate.verifyUrl} />
      <a href={certificate.verifyUrl} target="_blank" rel="noopener noreferrer" className={ACTION_BUTTON}>
        <ExternalIcon />
        {t('actions.openPublic')}
      </a>
      <LinkedInAction certificate={certificate} />
      <OpenBadgeAction certificate={certificate} />
      <dl className="mt-3 border-t border-line pt-4">
        <dt className="text-caption text-fg-subtle">{t('actions.status')}</dt>
        <dd className={`mt-1 text-small font-bold ${STATUS_TONE[certificate.status]}`}>{t(`status.${certificate.status}`)}</dd>
      </dl>
    </aside>
  );
}

/** Estado 17 do design: o certificado como fica no app, com as ações ao lado. */
export function CertificateView({ certificate }: { certificate: MyCertificate }) {
  const t = useTranslations('Certificate');
  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="font-title text-title-1 font-bold">
          {t.rich('title', { accent: (chunks) => <span className="text-lilac">{chunks}</span> })}
        </h1>
        <p className="mt-2 text-small text-fg-muted">{t('subtitle')}</p>
      </header>
      {certificate.status !== 'VALID' && (
        <p role="status" className={`rounded-option border px-5 py-3 text-small font-bold ${STATUS_NOTE_TONE[certificate.status]}`}>
          {t(`statusNote.${certificate.status}`)}
        </p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <CertificateCard certificate={certificate} />
        <ActionsPanel certificate={certificate} />
      </div>
    </div>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

function DownloadIcon() {
  return (
    <Icon>
      <path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />
    </Icon>
  );
}

function LinkIcon() {
  return (
    <Icon>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </Icon>
  );
}

function LinkedInIcon() {
  return (
    <Icon>
      <path d="M4 4h16v16H4zM8 11v5M8 8v.01M12 16v-5M12 13a2 2 0 0 1 4 0v3" />
    </Icon>
  );
}

function BadgeIcon() {
  return (
    <Icon>
      <path d="M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12M8.5 13.5 7 21l5-3 5 3-1.5-7.5" />
    </Icon>
  );
}

function ExternalIcon() {
  return (
    <Icon>
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </Icon>
  );
}
