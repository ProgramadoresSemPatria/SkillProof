import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getMessages } from '@/i18n/messages';
import type { Schemas } from '@/lib/api/client';
import TracksPage from './page';
import { toast } from 'sonner';

const push = vi.fn();
const replace = vi.fn();
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/tracks',
  useRouter: () => ({ push, replace }),
}));

const fetchMock = vi.fn<typeof fetch>();

type Me = Schemas['Me'];

// Espelha o exemplo `escolha-trilha` de `GET /v1/me` em backend/contracts/api.openapi.yaml.
const COM_GITHUB: Me = {
  user: { id: '0f1e2d3c-4b5a-4968-8776-655443322110', name: 'Ana Ribeiro', email: 'ana@example.com', role: 'USER' },
  github: { login: 'anaribeiro' },
  activeAttempt: null,
  cooldownUntil: null,
  certificate: null,
  eligibility: { canStart: true, blockedReason: null, until: null },
  serverTime: '2026-12-12T13:57:00Z',
};
const SEM_GITHUB: Me = { ...COM_GITHUB, github: null };

// Espelha o `AttemptSummary` e o `CertificateSummary` do contrato.
const ATTEMPT: NonNullable<Me['activeAttempt']> = {
  id: '7d1c2a4e-5b6f-4c3d-9e8a-1f2b3c4d5e6f',
  track: 'AI_ENGINEER',
  status: 'CHALLENGE',
  pausedFrom: null,
  paused: null,
  startedAt: '2026-12-12T13:58:00Z',
  currentStage: 'CHALLENGE',
  nextDeadlineAt: '2026-12-12T15:36:00Z',
  stages: {
    theory: { state: 'PASSED', tryNumber: 1, maxTries: 2, score: 87, progress: null },
    challenge: { state: 'IN_PROGRESS', tryNumber: 1, maxTries: 2, score: null, progress: { current: 2, total: 3 } },
    defense: { state: 'LOCKED', tryNumber: 0, maxTries: 2, score: null, progress: null },
  },
  challenge: { currentStep: 2, totalSteps: 3, repoFullName: 'anaribeiro/skillproof-ai-engineer-7f3k', lastPush: null },
};
const CERTIFICATE: NonNullable<Me['certificate']> = {
  code: 'SKP-7F3K-Q9DM',
  track: 'AI_ENGINEER',
  status: 'VALID',
  issuedAt: '2026-12-12T16:00:00Z',
  expiresAt: '2028-12-12T16:00:00Z',
  finalScore: 83,
  verifyUrl: 'https://skillproof.dev/verify/SKP-7F3K-Q9DM',
};

function problem(status: number, code: string) {
  return Response.json(
    { type: 'about:blank', title: code, status, code },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

async function renderTracks(search: { github?: string; code?: string } = {}) {
  const page = await TracksPage({ searchParams: Promise.resolve(search) });
  render(
    <NextIntlClientProvider locale="pt" messages={await getMessages('pt')}>
      {page}
    </NextIntlClientProvider>,
  );
}

function requestAt(index: number) {
  return fetchMock.mock.calls[index]?.[0] as Request;
}

describe('escolha da trilha', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.mocked(toast.error).mockClear();
    vi.mocked(toast.success).mockClear();
    window.history.replaceState(null, '', '/');
    push.mockReset();
    replace.mockReset();
    vi.unstubAllGlobals();
  });

  it('mostra as três trilhas, com AI Engineer escolhida', async () => {
    fetchMock.mockResolvedValue(Response.json(COM_GITHUB));
    await renderTracks();

    expect(await screen.findByRole('radio', { name: /AI Engineer/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Full Stack Engineer/ })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: /Data Engineer/ })).not.toBeChecked();
  });

  it('cada radio tem como nome acessível o título da trilha e a descrição como apoio', async () => {
    fetchMock.mockResolvedValue(Response.json(COM_GITHUB));
    await renderTracks();

    const ai = await screen.findByRole('radio', { name: 'AI Engineer' });
    expect(ai).toHaveAccessibleDescription(/Teoria sobre LLMs, RAG e avaliação/);
    expect(screen.getByRole('radio', { name: 'Full Stack Engineer' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Data Engineer' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: /AI_ENGINEER|FULL_STACK|DATA_ENGINEER/ })).not.toBeInTheDocument();
  });

  it('GH-01 sem GitHub conectado avisa e leva ao início do OAuth', async () => {
    fetchMock.mockResolvedValue(Response.json(SEM_GITHUB));
    await renderTracks();

    expect(await screen.findByText('GitHub não conectado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Conectar GitHub' })).toHaveAttribute(
      'href',
      '/api/v1/github/connect?returnTo=%2Ftracks',
    );
  });

  it('GH-02 o retorno ?github=connected mostra o aviso e limpa a query', async () => {
    window.history.replaceState(null, '', '/tracks?github=connected');
    fetchMock.mockResolvedValue(Response.json(COM_GITHUB));
    await renderTracks({ github: 'connected' });

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('GitHub conectado.', expect.anything()));
    expect(window.location.search).toBe('');
    expect(window.location.pathname).toBe('/tracks');
  });

  it.each([
    ['GITHUB_OAUTH_FAILED', 'Não foi possível conectar ao GitHub'],
    ['GITHUB_IN_USE', 'Esta conta do GitHub já está em uso.'],
  ])('GH-03 o retorno ?github=error&code=%s mostra o aviso de erro e limpa a query', async (code, message) => {
    window.history.replaceState(null, '', `/tracks?github=error&code=${code}`);
    fetchMock.mockResolvedValue(Response.json(SEM_GITHUB));
    await renderTracks({ github: 'error', code });

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringContaining(message), expect.anything()));
    expect(window.location.search).toBe('');
    // Segue com o link para tentar outra vez.
    expect(await screen.findByRole('link', { name: 'Conectar GitHub' })).toBeInTheDocument();
  });

  it('com GitHub conectado não mostra o aviso', async () => {
    fetchMock.mockResolvedValue(Response.json(COM_GITHUB));
    await renderTracks();

    await screen.findByRole('radio', { name: /AI Engineer/ });
    expect(screen.queryByText('GitHub não conectado')).not.toBeInTheDocument();
  });

  it('ATT-01 iniciar chama POST /v1/attempts com a trilha escolhida e vai ao dashboard', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(COM_GITHUB))
      .mockResolvedValueOnce(Response.json({ id: 'a1' }, { status: 201 }));
    await renderTracks();

    fireEvent.click(await screen.findByRole('radio', { name: /Data Engineer/ }));
    fireEvent.click(screen.getByRole('button', { name: /Começar pela teoria/ }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/attempt/theory'));
    const request = requestAt(1);
    expect(request.method).toBe('POST');
    expect(new URL(request.url).pathname).toBe('/api/v1/attempts');
    expect(await request.json()).toEqual({ track: 'DATA_ENGINEER' });
  });

  it.each(['ATTEMPT_ALREADY_ACTIVE', 'COOLDOWN_ACTIVE', 'ALREADY_CERTIFIED'])(
    'ATT-02/03/05 um 409 %s leva ao dashboard',
    async (code) => {
      fetchMock.mockResolvedValueOnce(Response.json(COM_GITHUB)).mockResolvedValueOnce(problem(409, code));
      await renderTracks();

      fireEvent.click(await screen.findByRole('button', { name: /Começar pela teoria/ }));

      await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
      expect(push).not.toHaveBeenCalled();
    },
  );

  it('outro erro da API mostra a mensagem e deixa tentar de novo', async () => {
    fetchMock.mockResolvedValueOnce(Response.json(COM_GITHUB)).mockResolvedValueOnce(problem(500, 'INTERNAL'));
    await renderTracks();

    const button = await screen.findByRole('button', { name: /Começar pela teoria/ });
    fireEvent.click(button);

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(
        'Não foi possível iniciar a trilha.',
        expect.objectContaining({ description: 'Tente novamente.' }),
      ),
    );
    expect(button).toBeEnabled();
    expect(push).not.toHaveBeenCalled();
  });

  describe('quem não pode iniciar vê o catálogo só para leitura, sem sair da tela', () => {
    /** Catálogo sem escolha: as três trilhas, nenhum radio, nenhum botão de começar e um atalho ao dashboard. */
    async function expectReadOnlyCatalog() {
      // O "Carregando…" também é um `status`: espera o catálogo antes de ler o aviso.
      const home = await screen.findByRole('link', { name: 'Ir para o início' });
      const notice = screen.getByRole('status');
      expect(screen.getByText('AI Engineer')).toBeInTheDocument();
      expect(screen.getByText('Full Stack Engineer')).toBeInTheDocument();
      expect(screen.getByText('Data Engineer')).toBeInTheDocument();
      expect(screen.queryByRole('radio')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Começar pela teoria/ })).not.toBeInTheDocument();
      expect(home).toHaveAttribute('href', '/dashboard');
      expect(replace).not.toHaveBeenCalled();
      expect(push).not.toHaveBeenCalled();
      return notice;
    }

    it('ATT-02 com tentativa em andamento, avisa a trilha dela e a marca no catálogo', async () => {
      fetchMock.mockResolvedValue(
        Response.json({
          ...COM_GITHUB,
          activeAttempt: { ...ATTEMPT, track: 'DATA_ENGINEER' },
          eligibility: { canStart: false, blockedReason: 'ATTEMPT_ACTIVE', until: null },
        }),
      );
      await renderTracks();

      const notice = await expectReadOnlyCatalog();
      expect(notice).toHaveTextContent('Você já tem a certificação Data Engineer em andamento.');
      const card = screen.getByRole('listitem', { name: 'Data Engineer' });
      expect(card).toHaveTextContent('Em andamento');
      expect(screen.getByRole('listitem', { name: 'AI Engineer' })).not.toHaveTextContent('Em andamento');
    });

    it('ATT-03 na carência, avisa a data em que poderá começar', async () => {
      fetchMock.mockResolvedValue(
        Response.json({
          ...COM_GITHUB,
          cooldownUntil: '2026-12-15T15:44:00Z',
          eligibility: { canStart: false, blockedReason: 'COOLDOWN', until: '2026-12-15T15:44:00Z' },
        }),
      );
      await renderTracks();

      const notice = await expectReadOnlyCatalog();
      expect(notice).toHaveTextContent(/Você poderá começar uma nova tentativa em 15 de dez\. de 2026/);
    });

    it('na carência com um certificado expirado, não marca a trilha dele como certificada', async () => {
      fetchMock.mockResolvedValue(
        Response.json({
          ...COM_GITHUB,
          certificate: { ...CERTIFICATE, status: 'EXPIRED' },
          cooldownUntil: '2026-12-15T15:44:00Z',
          eligibility: { canStart: false, blockedReason: 'COOLDOWN', until: '2026-12-15T15:44:00Z' },
        }),
      );
      await renderTracks();

      await expectReadOnlyCatalog();
      expect(screen.getByRole('listitem', { name: 'AI Engineer' })).not.toHaveTextContent('Certificado');
    });

    it('ATT-05 com certificado, avisa a trilha definitiva e a marca no catálogo', async () => {
      fetchMock.mockResolvedValue(
        Response.json({
          ...COM_GITHUB,
          certificate: CERTIFICATE,
          eligibility: { canStart: false, blockedReason: 'CERTIFIED', until: null },
        }),
      );
      await renderTracks();

      const notice = await expectReadOnlyCatalog();
      expect(notice).toHaveTextContent('Você já tem o certificado AI Engineer. Depois da emissão, a trilha fica definitiva.');
      expect(screen.getByRole('listitem', { name: 'AI Engineer' })).toHaveTextContent('Certificado');
    });

    it('sem motivo informado, mostra um aviso genérico', async () => {
      fetchMock.mockResolvedValue(
        Response.json({ ...COM_GITHUB, eligibility: { canStart: false, blockedReason: null, until: null } }),
      );
      await renderTracks();

      const notice = await expectReadOnlyCatalog();
      expect(notice).toHaveTextContent('Agora não é possível começar uma nova tentativa.');
    });
  });

  it('se /v1/me falhar, mostra o erro e permite tentar de novo', async () => {
    fetchMock.mockResolvedValueOnce(problem(500, 'INTERNAL')).mockResolvedValueOnce(Response.json(COM_GITHUB));
    await renderTracks();

    fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('radio', { name: /AI Engineer/ })).toBeInTheDocument();
  });
});
