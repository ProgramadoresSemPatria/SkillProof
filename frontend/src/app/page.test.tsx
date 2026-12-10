import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { getMessages } from '@/i18n/messages';
import { resolveLocale } from '@/i18n/locale';
import HomePage from './page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

async function renderHomeFor(acceptLanguage: string) {
  const locale = resolveLocale(acceptLanguage);
  const messages = await getMessages(locale);
  render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <HomePage />
    </NextIntlClientProvider>,
  );
}

describe('página inicial', () => {
  it('I18N-01 navegador pt-BR mostra a página inicial em português', async () => {
    await renderHomeFor('pt-BR,pt;q=0.9');
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Um certificado que mostra o trabalho, não só a nota.',
      }),
    ).toBeInTheDocument();
  });

  it('I18N-02 navegador en-US mostra a página inicial em inglês', async () => {
    await renderHomeFor('en-US,en;q=0.9');
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'A certificate that shows the work, not just the score.',
      }),
    ).toBeInTheDocument();
  });

  it('Landing visitante vê entrar, criar conta e verificar um certificado', async () => {
    await renderHomeFor('pt-BR,pt;q=0.9');
    expect(screen.getByRole('link', { name: /Criar conta/ })).toHaveAttribute('href', '/signup');
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login');
    expect(screen.getByText('Verificar um certificado')).toBeInTheDocument();
    expect(screen.getByLabelText('Código do certificado')).toBeInTheDocument();
  });
});
