import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getMessages } from '@/i18n/messages';
import { DemoModeBadge } from './demo-badge';

const API_URL = 'http://api.test';

function configResponse(demoMode: boolean) {
  return Response.json({
    demoMode,
    timing: {
      theoryQuestionCount: 15,
      theoryQuestionSeconds: demoMode ? 20 : 180,
      challengeSteps: 3,
      challengeSeconds: demoMode ? 300 : 3600,
      defenseStartWindowSeconds: 86400,
      defenseQuestionCount: demoMode ? 3 : 6,
      defenseAnswerSeconds: demoMode ? 60 : 240,
      cooldownSeconds: demoMode ? 0 : 259200,
    },
    scoring: {
      weights: { theory: 0.2, challenge: 0.4, defense: 0.4 },
      stageMinimum: 60,
      finalMinimum: 70,
      maxTriesPerStage: 2,
    },
  });
}

async function renderBadge() {
  const messages = await getMessages('pt');
  const badge = await DemoModeBadge();
  render(
    <NextIntlClientProvider locale="pt" messages={messages}>
      {badge}
    </NextIntlClientProvider>,
  );
}

describe('selo do modo demo', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubEnv('API_URL', API_URL);
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('DEMO-02 mostra o selo "Modo demo" quando a API está em modo demo', async () => {
    fetchMock.mockResolvedValue(configResponse(true));

    await renderBadge();

    expect(screen.getByText('Modo demo')).toBeInTheDocument();
    const request = fetchMock.mock.calls[0]?.[0] as Request;
    expect(request.url).toBe(`${API_URL}/v1/config`);
  });

  it('DEMO-02 não mostra o selo quando a API está fora do modo demo', async () => {
    fetchMock.mockResolvedValue(configResponse(false));

    await renderBadge();

    expect(screen.queryByText('Modo demo')).not.toBeInTheDocument();
  });

  it('DEMO-02 não mostra o selo quando o GET /v1/config falha', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    await renderBadge();

    expect(screen.queryByText('Modo demo')).not.toBeInTheDocument();
  });

  it('DEMO-02 não mostra o selo quando o GET /v1/config responde erro', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }));

    await renderBadge();

    expect(screen.queryByText('Modo demo')).not.toBeInTheDocument();
  });
});
