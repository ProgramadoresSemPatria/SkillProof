import { fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { getMessages } from '@/i18n/messages';
import { resolveLocale } from '@/i18n/locale';
import type { PublicConfig } from '@/lib/config';
import HomePage from './page';

const push = vi.hoisted(() => vi.fn());

// O acordeão do Liquid Glass lê `matchMedia` ao montar, e o jsdom não o tem.
vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
// O `next/font` só funciona com o compilador do Next; no teste basta o nome da variável CSS.
vi.mock('next/font/google', () => ({ Fraunces: () => ({ variable: 'font-fraunces' }) }));

// A página lê os números do GET /v1/config no servidor; aqui o teste decide o que a API responde.
const getPublicConfig = vi.hoisted(() => vi.fn<() => Promise<PublicConfig | null>>());
vi.mock('@/lib/config', () => ({ getPublicConfig }));

const DEMO_CONFIG: PublicConfig = {
  demoMode: true,
  timing: {
    theoryQuestionCount: 15,
    theoryQuestionSeconds: 20,
    challengeSteps: 3,
    challengeSeconds: 300,
    defenseStartWindowSeconds: 86400,
    defenseQuestionCount: 3,
    defenseAnswerSeconds: 60,
    cooldownSeconds: 0,
  },
  scoring: {
    weights: { theory: 0.2, challenge: 0.4, defense: 0.4 },
    stageMinimum: 60,
    finalMinimum: 70,
    maxTriesPerStage: 2,
  },
};

/** A página é um componente assíncrono de servidor: resolve primeiro e renderiza o resultado. */
async function renderHomeFor(acceptLanguage: string, config: PublicConfig | null = null) {
  getPublicConfig.mockResolvedValue(config);
  const locale = resolveLocale(acceptLanguage);
  const messages = await getMessages(locale);
  const page = await HomePage();
  render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {page}
    </NextIntlClientProvider>,
  );
}

describe('página inicial', () => {
  it('I18N-01 navegador pt-BR mostra a página inicial em português', async () => {
    await renderHomeFor('pt-BR,pt;q=0.9');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Um certificado que você precisa defender.' }),
    ).toBeInTheDocument();
  });

  it('I18N-02 navegador en-US mostra a página inicial em inglês', async () => {
    await renderHomeFor('en-US,en;q=0.9');
    expect(screen.getByRole('heading', { level: 1, name: 'A certificate you have to defend.' })).toBeInTheDocument();
  });

  it('Landing visitante vê entrar, começar a certificação e verificar um certificado', async () => {
    await renderHomeFor('pt-BR,pt;q=0.9');

    const start = screen.getAllByRole('link', { name: /Começar certificação/ });
    expect(start.length).toBeGreaterThan(0);
    start.forEach((link) => expect(link).toHaveAttribute('href', '/signup'));

    const login = screen.getAllByRole('link', { name: 'Entrar' });
    expect(login.length).toBeGreaterThan(0);
    login.forEach((link) => expect(link).toHaveAttribute('href', '/login'));

    expect(screen.getAllByText('Verificar um certificado').length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText('Código do certificado').length).toBeGreaterThan(0);
  });

  it('o campo do código fica dentro do botão "Verificar um certificado" e leva a /verify/<código>', async () => {
    await renderHomeFor('pt-BR,pt;q=0.9');
    const input = screen.getAllByLabelText('Código do certificado').at(0);
    const panel = input?.closest('details');
    if (!input || !panel) {
      throw new Error('o campo do código deveria estar dentro de um <details>');
    }
    expect(within(panel).getByText('Verificar um certificado')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: ' skp-7f3k-q9dm ' } });
    fireEvent.click(within(panel).getByRole('button', { name: /Conferir/ }));

    expect(push).toHaveBeenCalledWith('/verify/SKP-7F3K-Q9DM');
  });

  it('cada link do menu leva a uma seção que existe na página', async () => {
    await renderHomeFor('pt-BR,pt;q=0.9');
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(5);
    links.forEach((link) => {
      const id = link.getAttribute('href')?.replace('#', '') ?? '';
      expect(document.getElementById(id)).not.toBeNull();
    });
  });

  it('DEF-08 a etapa de defesa mostra os cinco critérios da rubrica', async () => {
    await renderHomeFor('pt-BR,pt;q=0.9');
    [
      'Compreensão do próprio código',
      'Justificativa das decisões',
      'Domínio dos conceitos',
      'Identificar problemas',
      'Propor melhorias',
    ].forEach((criterion) => expect(screen.getByText(criterion)).toBeInTheDocument());
  });

  it('sem resposta da API, mostra os valores oficiais da certificação', async () => {
    await renderHomeFor('pt-BR,pt;q=0.9', null);
    expect(screen.getByText('3 minutos por questão, sem voltar')).toBeInTheDocument();
    expect(screen.getByText('6 perguntas, 4 minutos por resposta')).toBeInTheDocument();
    expect(screen.getByText('3 dias de carência')).toBeInTheDocument();
  });

  it('DEMO-01 no modo demo, mostra os prazos encurtados que valem de verdade', async () => {
    await renderHomeFor('pt-BR,pt;q=0.9', DEMO_CONFIG);
    expect(screen.getByText('20 segundos por questão, sem voltar')).toBeInTheDocument();
    expect(screen.getByText('3 perguntas, 1 minuto por resposta')).toBeInTheDocument();
    expect(screen.getByText('Sem carência')).toBeInTheDocument();
    expect(screen.queryByText(/4 minutos por resposta/)).not.toBeInTheDocument();
  });

  it('DEMO-01 sem limite de tempo, a faixa diz "sem limite" em vez de um prazo de dias', async () => {
    await renderHomeFor('pt-BR,pt;q=0.9', { ...DEMO_CONFIG, timing: { ...DEMO_CONFIG.timing, challengeSeconds: 365 * 86400 } });
    expect(screen.getByText('sem limite de tempo no code challenge, num repositório seu')).toBeInTheDocument();
    expect(screen.queryByText('365 d')).not.toBeInTheDocument();
  });

  it('FAQ mostra as perguntas e usa a nota mínima que vem da API', async () => {
    await renderHomeFor('pt-BR,pt;q=0.9');
    expect(screen.getByText('Preciso de GitHub?')).toBeInTheDocument();
    expect(screen.getByText(/nenhuma etapa pode ficar abaixo de 60\. *$/m)).toBeInTheDocument();
  });

  it('não promete que falha técnica pausa durante o code challenge', async () => {
    await renderHomeFor('pt-BR,pt;q=0.9');
    expect(screen.getByText('Falha técnica não tira nota')).toBeInTheDocument();
    expect(screen.getByText(/na análise ou na defesa/)).toBeInTheDocument();
  });
});
