import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { getMessages } from '@/i18n/messages';
import { resolveLocale } from '@/i18n/locale';
import HomePage from './page';

const push = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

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

  it('o campo do código fica dentro do botão "Verificar um certificado" e leva a /verify/<código>', async () => {
    await renderHomeFor('pt-BR,pt;q=0.9');
    const panel = screen.getByLabelText('Código do certificado').closest('details');
    expect(panel).not.toBeNull();
    expect(panel).toContainElement(screen.getByText('Verificar um certificado'));

    fireEvent.change(screen.getByLabelText('Código do certificado'), { target: { value: ' skp-7f3k-q9dm ' } });
    fireEvent.click(screen.getByRole('button', { name: /Conferir/ }));

    expect(push).toHaveBeenCalledWith('/verify/SKP-7F3K-Q9DM');
  });
});
