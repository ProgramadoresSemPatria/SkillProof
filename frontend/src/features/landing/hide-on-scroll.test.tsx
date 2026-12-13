import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HideOnScroll } from './hide-on-scroll';

const hidden = () => screen.getByRole('banner').className.includes('translate-y');

describe('HideOnScroll', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('some depois de 4 s sem atividade e volta quando o mouse passa pelo topo', () => {
    render(<HideOnScroll>barra</HideOnScroll>);
    expect(hidden()).toBe(false);
    act(() => void vi.advanceTimersByTime(4000));
    expect(hidden()).toBe(true);
    fireEvent.mouseMove(window, { clientY: 500 });
    expect(hidden()).toBe(true);
    fireEvent.mouseMove(window, { clientY: 20 });
    expect(hidden()).toBe(false);
  });

  it('não some enquanto o mouse está parado na faixa do topo', () => {
    render(<HideOnScroll>barra</HideOnScroll>);
    fireEvent.mouseMove(window, { clientY: 20 });
    act(() => void vi.advanceTimersByTime(12000));
    expect(hidden()).toBe(false);
  });
});
