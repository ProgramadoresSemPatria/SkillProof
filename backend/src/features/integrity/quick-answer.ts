/** INT-06: janela, depois de voltar à aba, em que uma resposta da teoria vira sinal. */
export const QUICK_ANSWER_WINDOW_MS = 10_000;

/**
 * O retorno informado pelo navegador nunca vale mais tarde que o horário em que a API recebeu o sinal:
 * o cliente pode antecipar o retorno (menos sinais para ele), mas não inventar um retorno futuro.
 */
export function effectiveReturnAt(returnedAt: Date | null, receivedAt: Date): Date {
  return returnedAt && returnedAt < receivedAt ? returnedAt : receivedAt;
}

export function isQuickAnswerAfterReturn(returnedAt: Date, answeredAt: Date): boolean {
  const elapsed = answeredAt.getTime() - returnedAt.getTime();
  return elapsed >= 0 && elapsed <= QUICK_ANSWER_WINDOW_MS;
}
