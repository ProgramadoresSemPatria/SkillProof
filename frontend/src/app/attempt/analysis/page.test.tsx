import { act, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANALYSIS_POLL_MS } from '@/features/analysis/analysis';
import { getMessages } from '@/i18n/messages';
import type { Schemas } from '@/lib/api/client';
import AnalysisPage from './page';

const replace = vi.fn();
const router = { push: vi.fn(), replace };
vi.mock('next/navigation', () => ({
  usePathname: () => '/attempt/analysis',
  useRouter: () => router,
}));

type AnalysisState = Schemas['AnalysisState'];

// Espelham os exemplos de `GET /v1/attempts/current/analysis` em backend/contracts/api.openapi.yaml.
const SHA = 'a3f9c21e0b7d4c1f9a2e5b8c3d6f0a1b2c3d4e5f';
const ANALISANDO: AnalysisState = { status: 'RUNNING', attemptStatus: 'ANALYZING', pausedFrom: null, finalSha: SHA, startedAt: '2026-12-12T15:34:00Z', result: null };
const PAUSADA: AnalysisState = { ...ANALISANDO, status: 'PAUSED', attemptStatus: 'PAUSED', pausedFrom: 'ANALYZING' };
const CONCLUIDA: AnalysisState = {
  ...ANALISANDO,
  status: 'DONE',
  attemptStatus: 'DEFENSE',
  pausedFrom: null,
  result: {
    testsScore: 60,
    reviewScore: 18,
    challengeScore: 78,
    passed: true,
    outcome: 'ADVANCED',
    review: { score: 18, maxScore: 40, summary: 'Boa solução.', criteria: [] },
  },
};

const fetchMock = vi.fn<typeof fetch>();

function problem(status: number, code: string) {
  return Response.json(
    { type: 'about:blank', title: code, status, code },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

async function renderAnalysis() {
  render(
    <NextIntlClientProvider locale="pt" messages={await getMessages('pt')}>
      <AnalysisPage />
    </NextIntlClientProvider>,
  );
}

describe('tela da análise', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    replace.mockReset();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('mostra a análise em andamento com a revisão da IA rodando (13-13)', async () => {
    fetchMock.mockImplementation(async () => Response.json(ANALISANDO));
    await renderAnalysis();

    expect(await screen.findByRole('heading', { name: 'Analisando seu código' })).toBeInTheDocument();
    expect(screen.getByText('Arquivos do commit a3f9c21 coletados')).toBeInTheDocument();
    expect(screen.getByText('Revisão de código pela IA').closest('li')).toHaveAttribute('data-tone', 'running');
    expect(screen.getByText('em andamento')).toBeInTheDocument();
    expect(screen.queryByText('Pausada')).not.toBeInTheDocument();
  });

  it('mostra a avaliação pausada com a mensagem de ATT-09 e o aviso à equipe (13-04)', async () => {
    fetchMock.mockImplementation(async () => Response.json(PAUSADA));
    await renderAnalysis();

    expect(await screen.findByRole('heading', { name: 'Sua avaliação está pausada' })).toBeInTheDocument();
    expect(screen.getByText('Pausada')).toBeInTheDocument();
    expect(screen.getByText(/nenhuma nota foi perdida/)).toBeInTheDocument();
    expect(screen.getByText(/A equipe do Skillproof foi avisada/)).toBeInTheDocument();
    expect(screen.getByText('Revisão de código pela IA').closest('li')).toHaveAttribute('data-tone', 'failed');
  });

  it('consulta de novo enquanto roda e passa a mostrar a pausa quando o servidor pausa', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let current = ANALISANDO;
    fetchMock.mockImplementation(async () => Response.json(current));
    await renderAnalysis();
    await screen.findByRole('heading', { name: 'Analisando seu código' });

    current = PAUSADA;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ANALYSIS_POLL_MS + 50);
    });
    expect(await screen.findByRole('heading', { name: 'Sua avaliação está pausada' })).toBeInTheDocument();
  });

  it('segue consultando com a análise pausada e sai da pausa quando o admin retoma', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let current: AnalysisState = PAUSADA;
    fetchMock.mockImplementation(async () => Response.json(current));
    await renderAnalysis();
    await screen.findByRole('heading', { name: 'Sua avaliação está pausada' });

    current = ANALISANDO;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ANALYSIS_POLL_MS + 50);
    });
    expect(await screen.findByRole('heading', { name: 'Analisando seu código' })).toBeInTheDocument();

    current = CONCLUIDA;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ANALYSIS_POLL_MS + 50);
    });
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/attempt/defense'));
  });

  it('segue para a defesa quando a análise termina', async () => {
    fetchMock.mockImplementation(async () => Response.json(CONCLUIDA));
    await renderAnalysis();

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/attempt/defense'));
  });

  it.each([
    ['ADVANCED', '/attempt/defense'],
    ['RETRY_AVAILABLE', '/attempt/challenge'],
    ['ATTEMPT_FAILED', '/attempt/result'],
  ] as const)('com a análise pronta e outcome %s segue para %s', async (outcome, href) => {
    const passed = outcome === 'ADVANCED';
    const state: AnalysisState = {
      ...CONCLUIDA,
      result: { ...CONCLUIDA.result!, testsScore: passed ? 60 : 20, challengeScore: passed ? 78 : 38, passed, outcome },
    };
    fetchMock.mockImplementation(async () => Response.json(state));
    await renderAnalysis();

    await waitFor(() => expect(replace).toHaveBeenCalledWith(href));
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it('com a análise pronta e sem resultado no corpo segue para a defesa', async () => {
    fetchMock.mockImplementation(async () => Response.json({ ...CONCLUIDA, result: null }));
    await renderAnalysis();

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/attempt/defense'));
  });

  it.each([404, 409])('volta ao dashboard quando a API responde %s', async (status) => {
    fetchMock.mockImplementation(async () => problem(status, 'NO_ACTIVE_ATTEMPT'));
    await renderAnalysis();

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
  });

  it('mostra o erro e deixa tentar de novo quando a rede falha', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    fetchMock.mockImplementation(async () => Response.json(ANALISANDO));
    await renderAnalysis();

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar a análise.');
    screen.getByRole('button', { name: 'Tentar de novo' }).click();
    expect(await screen.findByRole('heading', { name: 'Analisando seu código' })).toBeInTheDocument();
  });
});
