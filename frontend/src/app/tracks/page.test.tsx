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

function problem(status: number, code: string) {
  return Response.json(
    { type: 'about:blank', title: code, status, code },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

async function renderTracks() {
  render(
    <NextIntlClientProvider locale="pt" messages={await getMessages('pt')}>
      <TracksPage />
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
      '/api/v1/github/connect',
    );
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

  it('quem não pode iniciar (carência, tentativa ativa ou certificado) vai ao dashboard', async () => {
    fetchMock.mockResolvedValue(
      Response.json({
        ...COM_GITHUB,
        eligibility: { canStart: false, blockedReason: 'COOLDOWN', until: '2026-12-15T15:44:00Z' },
      }),
    );
    await renderTracks();

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('se /v1/me falhar, mostra o erro e permite tentar de novo', async () => {
    fetchMock.mockResolvedValueOnce(problem(500, 'INTERNAL')).mockResolvedValueOnce(Response.json(COM_GITHUB));
    await renderTracks();

    fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('radio', { name: /AI Engineer/ })).toBeInTheDocument();
  });
});
