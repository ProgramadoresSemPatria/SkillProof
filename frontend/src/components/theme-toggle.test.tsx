import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { THEME_KEY } from '@/lib/theme';
import { ThemeToggle } from './theme-toggle';

const messages = { Theme: { toggle: 'Modo escuro' } };

function renderToggle() {
  return render(
    <NextIntlClientProvider locale="pt" messages={messages}>
      <ThemeToggle />
    </NextIntlClientProvider>,
  );
}

describe('alternar tema', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.dataset.theme = 'dark';
  });
  afterEach(cleanup);

  it('a chave tem nome acessível e começa ligada (escuro)', () => {
    renderToggle();
    const toggle = screen.getByRole('switch', { name: 'Modo escuro' });
    expect(toggle.getAttribute('aria-checked')).toBe('true');
  });

  it('desligar vai para o claro, grava a escolha e ligar volta ao escuro', () => {
    renderToggle();
    const toggle = screen.getByRole('switch', { name: 'Modo escuro' });

    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
    expect(toggle.getAttribute('aria-checked')).toBe('false');

    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
  });

  it('abre no claro quando o tema salvo já era claro (o script do head aplicou antes)', () => {
    document.documentElement.dataset.theme = 'light';
    renderToggle();
    expect(screen.getByRole('switch', { name: 'Modo escuro' }).getAttribute('aria-checked')).toBe('false');
  });
});
