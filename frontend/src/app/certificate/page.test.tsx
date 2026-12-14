import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getMessages } from '@/i18n/messages';
import type { Schemas } from '@/lib/api/client';
import CertificatePage from './page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/certificate',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

type MyCertificate = Schemas['MyCertificate'];

// Espelha o exemplo `certificado-no-app` de `GET /v1/certificates/mine` em backend/contracts/api.openapi.yaml.
const CERTIFICADO: MyCertificate = {
  code: 'SKP-7F3K-Q9DM',
  track: 'AI_ENGINEER',
  name: 'Ana Ribeiro',
  status: 'VALID',
  issuedAt: '2026-12-12T15:44:00Z',
  expiresAt: '2028-12-12T15:44:00Z',
  finalScore: 83,
  stageScores: { theory: 87, challenge: 78, defense: 86 },
  repoUrl: 'https://github.com/anaribeiro/skillproof-ai-engineer-7f3k',
  finalSha: 'a3f9c21e0b7d4c1f9a2e5b8c3d6f0a1b2c3d4e5f',
  verifyUrl: 'https://skillproof.example/verify/SKP-7F3K-Q9DM',
  pdfUrl: '/v1/certificates/SKP-7F3K-Q9DM/pdf',
};
const PDF_BODY = '%PDF-1.7 certificado';
const NAO_ENCONTRADO = {
  type: 'about:blank',
  title: 'Certificado não encontrado',
  status: 404,
  code: 'CERTIFICATE_NOT_FOUND',
};

const OPEN_BADGE_PATH = '/api/v1/certificates/mine/openbadge';
// VC-JWT no formato do `OpenBadgeExport.jwt` (JWS compacto); o conteúdo não importa para o web, que só o entrega.
const OPEN_BADGE_JWT = 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJza2lsbHByb29mIn0.c2lnbmF0dXJh';
const OPEN_BADGE_EXPORT = {
  jwt: OPEN_BADGE_JWT,
  credential: { id: 'urn:uuid:5b1c0a52-6f0e-5a8b-9c1d-2e3f4a5b6c7d', type: ['VerifiableCredential', 'OpenBadgeCredential'] },
};

const fetchMock = vi.fn<(request: Request) => Promise<Response>>();
const createObjectURL = vi.fn<(blob: Blob) => string>();
const revokeObjectURL = vi.fn<(url: string) => void>();

function notExportable(status: string) {
  return Response.json(
    { type: 'about:blank', title: 'Certificado não pode ser exportado', status: 409, code: 'CERTIFICATE_NOT_EXPORTABLE', details: { status } },
    { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

/**
 * Responde `GET /v1/certificates/mine`, o PDF e o export do Open Badge; o corpo do PDF é string porque o
 * Blob do jsdom não serve ao undici.
 */
function serveCertificate(
  certificate: MyCertificate = CERTIFICADO,
  pdf: () => Response = () => pdfResponse(),
  openBadge: () => Response = () => Response.json(OPEN_BADGE_EXPORT),
) {
  fetchMock.mockImplementation(async (request) => {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/v1/certificates/mine') {
      return Response.json(certificate);
    }
    if (pathname === `/api${certificate.pdfUrl}`) {
      return pdf();
    }
    if (pathname === OPEN_BADGE_PATH) {
      return openBadge();
    }
    return new Response(null, { status: 500 });
  });
}

function openBadgeRequests() {
  return fetchMock.mock.calls.filter(([request]) => new URL(request.url).pathname === OPEN_BADGE_PATH);
}

function pdfResponse() {
  return new Response(PDF_BODY, { headers: { 'Content-Type': 'application/pdf' } });
}

async function renderCertificate() {
  render(
    <NextIntlClientProvider locale="pt" timeZone="America/Sao_Paulo" messages={await getMessages('pt')}>
      <CertificatePage />
    </NextIntlClientProvider>,
  );
}

describe('tela do certificado', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    Object.assign(URL, { createObjectURL, revokeObjectURL });
  });

  afterEach(() => {
    fetchMock.mockReset();
    createObjectURL.mockReset();
    revokeObjectURL.mockReset();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('CERT-04 mostra os detalhes do certificado (estado 17)', async () => {
    serveCertificate();
    await renderCertificate();

    expect(await screen.findByRole('heading', { name: 'Ana Ribeiro' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Seu certificado' })).toBeInTheDocument();
    expect(screen.getByText('AI Engineer')).toBeInTheDocument();
    const details = Object.fromEntries(
      screen.getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent]),
    );
    expect(details).toEqual({
      Emissão: '12/12/2026',
      Validade: '12/12/2028',
      Nota: '83 / 100',
      ID: 'SKP-7F3K-Q9DM',
      Status: 'Válido',
    });
    expect(screen.getByRole('link', { name: 'Abrir página pública' })).toHaveAttribute(
      'href',
      'https://skillproof.example/verify/SKP-7F3K-Q9DM',
    );
  });

  it('CERT-04 mostra quando o certificado foi revogado', async () => {
    serveCertificate({ ...CERTIFICADO, status: 'REVOKED' });
    await renderCertificate();

    expect(await screen.findByText('Revogado')).toBeInTheDocument();
    expect(screen.queryByText('Válido')).not.toBeInTheDocument();
  });

  it.each([
    ['REVOKED', 'Revogado', 'Este certificado foi revogado e não vale mais como comprovação.'],
    ['EXPIRED', 'Expirado', 'Este certificado passou da validade.'],
  ] as const)('com status %s mostra o aviso do status e mantém o Baixar PDF', async (status, label, notice) => {
    serveCertificate({ ...CERTIFICADO, status });
    await renderCertificate();

    await screen.findByRole('heading', { name: 'Ana Ribeiro' });
    expect(screen.getByRole('status')).toHaveTextContent(notice);
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Baixar PDF' })).toBeEnabled();
  });

  it('com certificado válido não mostra aviso de status', async () => {
    serveCertificate();
    await renderCertificate();

    await screen.findByRole('heading', { name: 'Ana Ribeiro' });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('CERT-04 baixa o PDF do certificado', async () => {
    const downloads: Array<{ href: string; download: string }> = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push({ href: this.href, download: this.download });
    });
    createObjectURL.mockReturnValue('blob:http://localhost/pdf-1');
    serveCertificate();
    await renderCertificate();

    fireEvent.click(await screen.findByRole('button', { name: 'Baixar PDF' }));

    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(downloads[0]).toEqual({ href: 'blob:http://localhost/pdf-1', download: 'skillproof-SKP-7F3K-Q9DM.pdf' });
    const pdf = createObjectURL.mock.calls[0]?.[0];
    expect(await pdf?.text()).toBe(PDF_BODY);
    expect(screen.getByRole('button', { name: 'Baixar PDF' })).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('CERT-04 avisa quando o PDF não pode ser baixado', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    serveCertificate(CERTIFICADO, () => Response.json(NAO_ENCONTRADO, { status: 404 }));
    await renderCertificate();

    fireEvent.click(await screen.findByRole('button', { name: 'Baixar PDF' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível baixar o PDF.');
    expect(click).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Ana Ribeiro' })).toBeInTheDocument();
  });

  it('CERT-04 copia o link de verificação', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    serveCertificate();
    await renderCertificate();

    fireEvent.click(await screen.findByRole('button', { name: 'Copiar link de verificação' }));

    expect(await screen.findByText('Link copiado')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith('https://skillproof.example/verify/SKP-7F3K-Q9DM');
  });

  it('avisa quando o link não pode ser copiado', async () => {
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: vi.fn().mockRejectedValue(new Error('negado')) } });
    serveCertificate();
    await renderCertificate();

    fireEvent.click(await screen.findByRole('button', { name: 'Copiar link de verificação' }));

    expect(await screen.findByText('Não foi possível copiar o link.')).toBeInTheDocument();
    expect(screen.queryByText('Link copiado')).not.toBeInTheDocument();
  });

  it('SHARE-01 abre o formulário de certificação do LinkedIn com os dados do certificado', async () => {
    serveCertificate();
    await renderCertificate();

    const link = await screen.findByRole('link', { name: 'Adicionar ao LinkedIn' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    const url = new URL(link.getAttribute('href') ?? '');
    expect(`${url.origin}${url.pathname}`).toBe('https://www.linkedin.com/profile/add');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      startTask: 'CERTIFICATION_NAME',
      name: 'Skillproof AI Engineer',
      organizationName: 'Skillproof',
      issueYear: '2026',
      issueMonth: '12',
      expirationYear: '2028',
      expirationMonth: '12',
      certUrl: 'https://skillproof.example/verify/SKP-7F3K-Q9DM',
      certId: 'SKP-7F3K-Q9DM',
    });
  });

  it('SHARE-01 usa o mês em UTC, de 1 a 12', async () => {
    serveCertificate({ ...CERTIFICADO, issuedAt: '2027-01-01T01:00:00Z', expiresAt: '2029-01-01T01:00:00Z' });
    await renderCertificate();

    const link = await screen.findByRole('link', { name: 'Adicionar ao LinkedIn' });
    const params = new URL(link.getAttribute('href') ?? '').searchParams;
    expect([params.get('issueYear'), params.get('issueMonth')]).toEqual(['2027', '1']);
    expect([params.get('expirationYear'), params.get('expirationMonth')]).toEqual(['2029', '1']);
  });

  it.each(['REVOKED', 'EXPIRED'] as const)('SHARE-03 com status %s desabilita o LinkedIn', async (status) => {
    serveCertificate({ ...CERTIFICADO, status });
    await renderCertificate();

    await screen.findByRole('heading', { name: 'Ana Ribeiro' });
    expect(screen.getByRole('button', { name: 'Adicionar ao LinkedIn' })).toBeDisabled();
    expect(screen.queryByRole('link', { name: 'Adicionar ao LinkedIn' })).not.toBeInTheDocument();
  });

  it('P3-02 exporta o Open Badge: baixa o VC-JWT como skillproof-<código>.jwt', async () => {
    const downloads: Array<{ href: string; download: string }> = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push({ href: this.href, download: this.download });
    });
    createObjectURL.mockReturnValue('blob:http://localhost/openbadge-1');
    serveCertificate();
    await renderCertificate();

    fireEvent.click(await screen.findByRole('button', { name: 'Exportar Open Badge' }));

    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(downloads[0]).toEqual({ href: 'blob:http://localhost/openbadge-1', download: 'skillproof-SKP-7F3K-Q9DM.jwt' });
    const file = createObjectURL.mock.calls[0]?.[0];
    expect(file?.type).toBe('application/jwt');
    expect(await file?.text()).toBe(OPEN_BADGE_JWT);
    expect(screen.getByRole('button', { name: 'Exportar Open Badge' })).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each(['REVOKED', 'EXPIRED'] as const)('P3-05 com status %s desabilita o Exportar Open Badge', async (status) => {
    serveCertificate({ ...CERTIFICADO, status });
    await renderCertificate();

    await screen.findByRole('heading', { name: 'Ana Ribeiro' });
    const button = screen.getByRole('button', { name: 'Exportar Open Badge' });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(openBadgeRequests()).toHaveLength(0);
  });

  it.each([
    ['REVOKED', 'Certificado revogado não pode ser exportado como Open Badge.'],
    ['EXPIRED', 'Certificado expirado não pode ser exportado como Open Badge.'],
    ['INVALID_SIGNATURE', 'A assinatura deste certificado não confere, por isso ele não pode ser exportado.'],
  ] as const)('P3-05 com CERTIFICATE_NOT_EXPORTABLE (%s) mostra a mensagem traduzida e não baixa nada', async (status, message) => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    serveCertificate(CERTIFICADO, undefined, () => notExportable(status));
    await renderCertificate();

    fireEvent.click(await screen.findByRole('button', { name: 'Exportar Open Badge' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(click).not.toHaveBeenCalled();
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('P3-05 em inglês mostra a mensagem do CERTIFICATE_NOT_EXPORTABLE traduzida', async () => {
    serveCertificate(CERTIFICADO, undefined, () => notExportable('REVOKED'));
    render(
      <NextIntlClientProvider locale="en" timeZone="America/Sao_Paulo" messages={await getMessages('en')}>
        <CertificatePage />
      </NextIntlClientProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Export Open Badge' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('A revoked certificate cannot be exported as an Open Badge.');
  });

  it.each([
    ['500 SERVICE_UNAVAILABLE', () => Response.json({ type: 'about:blank', title: 'Erro', status: 500, code: 'SERVICE_UNAVAILABLE' }, { status: 500 })],
    ['409 sem details.status', () => Response.json({ type: 'about:blank', title: 'x', status: 409, code: 'CERTIFICATE_NOT_EXPORTABLE' }, { status: 409 })],
    ['404 CERTIFICATE_NOT_FOUND', () => Response.json(NAO_ENCONTRADO, { status: 404 })],
  ] as const)('avisa com a mensagem genérica quando o Open Badge falha (%s)', async (_name, response) => {
    serveCertificate(CERTIFICADO, undefined, response);
    await renderCertificate();

    fireEvent.click(await screen.findByRole('button', { name: 'Exportar Open Badge' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível exportar o Open Badge.');
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Ana Ribeiro' })).toBeInTheDocument();
  });

  it('mostra o carregamento enquanto o certificado não chega', async () => {
    fetchMock.mockImplementation(() => new Promise<Response>(() => undefined));
    await renderCertificate();

    expect(screen.getByRole('status')).toHaveTextContent('Carregando o certificado…');
    expect(screen.queryByRole('button', { name: 'Baixar PDF' })).not.toBeInTheDocument();
  });

  it('sem certificado (CERTIFICATE_NOT_FOUND), diz que ainda não há certificado e leva ao painel', async () => {
    fetchMock.mockImplementation(async () =>
      Response.json(NAO_ENCONTRADO, { status: 404, headers: { 'Content-Type': 'application/problem+json' } }),
    );
    await renderCertificate();

    expect(await screen.findByRole('heading', { name: 'Você ainda não tem certificado.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao painel' })).toHaveAttribute('href', '/dashboard');
    expect(screen.queryByRole('button', { name: 'Baixar PDF' })).not.toBeInTheDocument();
  });

  it.each([
    ['500 SERVICE_UNAVAILABLE', 500, { type: 'about:blank', title: 'Erro', status: 500, code: 'SERVICE_UNAVAILABLE' }],
    ['404 de outro código', 404, { type: 'about:blank', title: 'Outro', status: 404, code: 'ATTEMPT_NOT_FOUND' }],
    ['500 sem corpo', 500, null],
  ] as const)('trata %s como falha com Tentar de novo, não como estado vazio', async (_name, status, body) => {
    fetchMock.mockImplementation(async () =>
      body
        ? Response.json(body, { status, headers: { 'Content-Type': 'application/problem+json' } })
        : new Response(null, { status }),
    );
    await renderCertificate();

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar o certificado.');
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Você ainda não tem certificado.' })).not.toBeInTheDocument();
  });

  it('oferece tentar de novo quando a carga falha', async () => {
    fetchMock.mockRejectedValueOnce(new Error('rede'));
    await renderCertificate();

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar o certificado.');
    serveCertificate();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('heading', { name: 'Ana Ribeiro' })).toBeInTheDocument();
  });
});
