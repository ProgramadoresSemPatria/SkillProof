import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { getMessages } from '@/i18n/messages';
import { AppShell } from './app-shell';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
}));

async function renderShell() {
  render(
    <NextIntlClientProvider locale="pt" timeZone="America/Sao_Paulo" messages={await getMessages('pt')}>
      <AppShell>
        <p>Conteúdo da tela</p>
      </AppShell>
    </NextIntlClientProvider>,
  );
  const openButton = screen.getByRole('button', { name: 'Abrir menu' });
  const menu = document.getElementById(openButton.getAttribute('aria-controls') ?? '');
  if (!menu) {
    throw new Error('o botão do menu não aponta para o menu');
  }
  return { openButton, menu };
}

describe('AppShell no celular', () => {
  it('começa com o menu fechado e o conteúdo visível', async () => {
    const { openButton, menu } = await renderShell();

    expect(openButton).toHaveAttribute('aria-expanded', 'false');
    expect(menu).toHaveAttribute('data-state', 'closed');
    expect(screen.getByText('Conteúdo da tela')).toBeInTheDocument();
  });

  it('no topo, a logo vem antes do botão de menu (logo à esquerda, menu à direita)', async () => {
    const { openButton } = await renderShell();
    const header = openButton.closest('header');
    const logoLink = header?.querySelector('a[href="/dashboard"]');

    expect(logoLink).not.toBeNull();
    expect(logoLink?.compareDocumentPosition(openButton)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('abre o menu pelo botão do topo e põe o foco no botão de fechar', async () => {
    const { openButton, menu } = await renderShell();

    fireEvent.click(openButton);

    expect(openButton).toHaveAttribute('aria-expanded', 'true');
    expect(menu).toHaveAttribute('data-state', 'open');
    expect(screen.getByRole('button', { name: 'Fechar menu' })).toHaveFocus();
  });

  it('fecha com Esc e devolve o foco ao botão do topo', async () => {
    const { openButton, menu } = await renderShell();
    fireEvent.click(openButton);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(menu).toHaveAttribute('data-state', 'closed');
    expect(openButton).toHaveFocus();
  });

  it('fecha pelo botão de fechar', async () => {
    const { openButton, menu } = await renderShell();
    fireEvent.click(openButton);

    fireEvent.click(screen.getByRole('button', { name: 'Fechar menu' }));

    expect(menu).toHaveAttribute('data-state', 'closed');
    expect(openButton).toHaveAttribute('aria-expanded', 'false');
  });

  it('fecha ao escolher um destino no menu', async () => {
    const { openButton, menu } = await renderShell();
    fireEvent.click(openButton);
    // O jsdom não navega entre documentos; o teste só observa a gaveta.
    const link = screen.getByRole('link', { name: 'Meus certificados' });
    link.addEventListener('click', (event) => event.preventDefault());

    fireEvent.click(link);

    expect(menu).toHaveAttribute('data-state', 'closed');
  });

  it('marca a tela atual no menu', async () => {
    await renderShell();

    expect(screen.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page');
  });
});
