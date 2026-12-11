/**
 * Teto de custo de IA por tentativa (design.md, "Teto de custo por tentativa"). Antes de cada
 * chamada compara o gasto acumulado mais a estimativa da chamada com o teto; passou, pausa.
 */
export type AiCall = 'review' | 'question' | 'evaluate';

// Estimativas em milionésimos de dólar, com o Haiku 5.5 (US$ 0,02 a 0,03 por tentativa inteira).
// Com `REVIEW_MODEL=claude-sonnet-5-5` a revisão custa cerca de US$ 0,12: ajuste aqui se a troca for definitiva.
export const CALL_ESTIMATE_MICROS: Record<AiCall, number> = {
  review: 10_000,
  question: 2_000,
  evaluate: 5_000,
};

export function exceedsCostCeiling(spentMicros: number, call: AiCall, ceilingMicros: number): boolean {
  return spentMicros + CALL_ESTIMATE_MICROS[call] > ceilingMicros;
}
