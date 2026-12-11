import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useIntegrity, type IntegrityStage, type SendSignal } from './use-integrity';

function Harness({
  stage = 'THEORY',
  send,
  enabled,
}: {
  stage?: IntegrityStage;
  send: SendSignal;
  enabled?: boolean;
}) {
  const { questionProps, answerProps } = useIntegrity({ stage, questionIndex: 4, send, enabled });
  return (
    <div>
      <p data-testid="question" {...questionProps}>
        Pergunta
      </p>
      <textarea aria-label="resposta" {...answerProps} />
    </div>
  );
}

function setVisibility(state: 'hidden' | 'visible') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  fireEvent(document, new Event('visibilitychange'));
}

describe('useIntegrity', () => {
  let send: ReturnType<typeof vi.fn<SendSignal>>;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-12T14:05:02Z'));
    send = vi.fn<SendSignal>(async () => undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
  });

  async function flush() {
    await act(async () => {});
  }

  it('troca de aba gera um único TAB_SWITCH, mesmo com blur e focus junto', async () => {
    render(<Harness send={send} />);

    fireEvent.blur(window);
    setVisibility('hidden');
    vi.setSystemTime(new Date('2026-12-12T14:05:10Z'));
    fireEvent.focus(window); // foco chega antes de a aba ficar visível: não envia
    setVisibility('visible');
    await flush();

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      kind: 'TAB_SWITCH',
      stage: 'THEORY',
      at: '2026-12-12T14:05:10.000Z',
      leftAt: '2026-12-12T14:05:02.000Z',
      returnedAt: '2026-12-12T14:05:10.000Z',
      ref: { questionIndex: 4 },
    });
  });

  it('perda de foco com a aba visível gera WINDOW_BLUR', async () => {
    render(<Harness send={send} />);

    fireEvent.blur(window);
    fireEvent.focus(window);
    await flush();

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'WINDOW_BLUR', stage: 'THEORY', ref: { questionIndex: 4 } }),
    );
  });

  it('na defesa, o sinal referencia a pergunta por turnIndex (DEF-07)', async () => {
    render(<Harness stage="DEFENSE" send={send} />);

    fireEvent.paste(screen.getByLabelText('resposta'));
    await flush();

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'PASTE_ATTEMPT', stage: 'DEFENSE', ref: { turnIndex: 4 } }),
    );
  });

  it('copiar é impedido e gera COPY_ATTEMPT', async () => {
    render(<Harness send={send} />);

    const notPrevented = fireEvent.copy(screen.getByTestId('question'));
    await flush();

    expect(notPrevented).toBe(false);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ kind: 'COPY_ATTEMPT' }));
  });

  it('colar é impedido e gera PASTE_ATTEMPT na defesa', async () => {
    render(<Harness stage="DEFENSE" send={send} />);

    const notPrevented = fireEvent.paste(screen.getByLabelText('resposta'));
    await flush();

    expect(notPrevented).toBe(false);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ kind: 'PASTE_ATTEMPT', stage: 'DEFENSE' }));
  });

  it('menu de contexto e seleção são bloqueados sem gerar sinal', async () => {
    render(<Harness send={send} />);
    const question = screen.getByTestId('question');

    expect(fireEvent.contextMenu(question)).toBe(false);
    expect(question).toHaveStyle({ userSelect: 'none' });
    await flush();

    expect(send).not.toHaveBeenCalled();
  });

  it('falha no envio não quebra nada', async () => {
    send.mockRejectedValue(new Error('rede'));
    render(<Harness send={send} />);

    fireEvent.paste(screen.getByLabelText('resposta'));
    await flush();

    expect(send).toHaveBeenCalledTimes(1);
  });

  it('desligado, não bloqueia nem envia', async () => {
    render(<Harness send={send} enabled={false} />);

    expect(fireEvent.copy(screen.getByTestId('question'))).toBe(true);
    expect(fireEvent.paste(screen.getByLabelText('resposta'))).toBe(true);
    fireEvent.blur(window);
    fireEvent.focus(window);
    await flush();

    expect(send).not.toHaveBeenCalled();
  });
});
