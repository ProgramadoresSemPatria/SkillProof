'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { ClipboardEvent, CSSProperties, DragEvent, MouseEvent } from 'react';
import { browserApi } from '@/lib/api/browser';
import type { Schemas } from '@/lib/api/client';

type SignalRequest = Schemas['SignalRequest'];

export type IntegrityStage = SignalRequest['stage'];

/** Envia um sinal à API. Injetável para os testes. */
export type SendSignal = (signal: SignalRequest) => Promise<unknown>;

interface UseIntegrityOptions {
  stage: IntegrityStage;
  /** Questão ou pergunta em exibição, anexada aos sinais (`ref.questionIndex` na teoria, `ref.turnIndex` na defesa). */
  questionIndex?: number;
  /** Desliga os bloqueios e os sinais (por exemplo, enquanto a etapa não começou). */
  enabled?: boolean;
  send?: SendSignal;
}

const defaultSend: SendSignal = (body) =>
  browserApi().POST('/v1/attempts/current/signals', { body });

const preventDefault = (event: { preventDefault: () => void }) => event.preventDefault();

const NO_SELECT_STYLE: CSSProperties = { userSelect: 'none', WebkitUserSelect: 'none' };

/** Saída da aba ou da janela ainda sem volta. */
interface Absence {
  leftAt: Date;
  /** A aba chegou a ficar oculta (troca de aba), não só sem foco. */
  tabHidden: boolean;
}

/**
 * Integridade na teoria e na defesa (INT-01, INT-05, DEF-07). Os sinais nunca mudam
 * nota nem tela (INT-03): se o envio falha, o candidato não percebe.
 *
 * - Troca de aba e perda de foco: um único `TAB_SWITCH` (com `leftAt` e `returnedAt`)
 *   quando a aba ficou oculta; `WINDOW_BLUR` só quando a aba seguiu visível.
 * - `questionProps` vai no texto da questão ou da pergunta: bloqueia selecionar,
 *   arrastar e o menu de contexto, e registra a tentativa de copiar.
 * - `answerProps` vai no campo de resposta: bloqueia e registra o colar.
 *   Não usa `user-select: none`, que impediria digitar no Safari.
 */
export function useIntegrity({ stage, questionIndex, enabled = true, send = defaultSend }: UseIntegrityOptions) {
  // Os listeners não precisam ser recriados a cada troca de questão.
  const latest = useRef({ stage, questionIndex, send });
  useEffect(() => {
    latest.current = { stage, questionIndex, send };
  }, [stage, questionIndex, send]);

  const report = useCallback((signal: Omit<SignalRequest, 'stage' | 'ref'>) => {
    const { stage: current, questionIndex: index, send: sendSignal } = latest.current;
    const body: SignalRequest = {
      ...signal,
      stage: current,
      // Na defesa o contrato referencia a pergunta por `turnIndex`; na teoria, por `questionIndex`.
      ...(index === undefined ? {} : { ref: current === 'DEFENSE' ? { turnIndex: index } : { questionIndex: index } }),
    };
    // Sinal perdido não pode atrapalhar o candidato.
    void Promise.resolve()
      .then(() => sendSignal(body))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let absence: Absence | null = null;

    const leave = (tabHidden: boolean) => {
      absence ??= { leftAt: new Date(), tabHidden };
      absence.tabHidden ||= tabHidden;
    };

    const comeBack = () => {
      // Num evento de foco com a aba ainda oculta, espera o `visibilitychange`.
      if (!absence || document.visibilityState === 'hidden') {
        return;
      }
      const returnedAt = new Date();
      const { leftAt, tabHidden } = absence;
      absence = null;
      if (tabHidden) {
        report({
          kind: 'TAB_SWITCH',
          at: returnedAt.toISOString(),
          leftAt: leftAt.toISOString(),
          returnedAt: returnedAt.toISOString(),
        });
      } else {
        report({ kind: 'WINDOW_BLUR', at: returnedAt.toISOString() });
      }
    };

    const onVisibility = () => (document.visibilityState === 'hidden' ? leave(true) : comeBack());
    const onBlur = () => leave(false);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', comeBack);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', comeBack);
    };
  }, [enabled, report]);

  const onCopy = useCallback(
    (event: ClipboardEvent) => {
      event.preventDefault();
      report({ kind: 'COPY_ATTEMPT', at: new Date().toISOString() });
    },
    [report],
  );

  const onPaste = useCallback(
    (event: ClipboardEvent) => {
      event.preventDefault();
      report({ kind: 'PASTE_ATTEMPT', at: new Date().toISOString() });
    },
    [report],
  );

  return useMemo(
    () =>
      enabled
        ? {
            questionProps: {
              style: NO_SELECT_STYLE,
              onCopy,
              onCut: preventDefault,
              onContextMenu: (event: MouseEvent) => event.preventDefault(),
              onDragStart: (event: DragEvent) => event.preventDefault(),
            },
            answerProps: { onPaste, onDrop: preventDefault },
          }
        : { questionProps: {}, answerProps: {} },
    [enabled, onCopy, onPaste],
  );
}
