import { useEffect, useState } from 'react';
import { UNLIMITED_SECONDS } from '@/lib/unlimited';

/**
 * Segundos que faltam para `deadline`, contados pelo relógio da API: `serverTime` é o
 * instante do servidor quando a resposta foi montada, então o desvio do relógio do
 * navegador não muda o resultado. Devolve `null` sem prazo.
 */
export function useCountdown(deadline: string | null, serverTime: string): number | null {
  const [offset] = useState(() => new Date(serverTime).getTime() - Date.now());
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!deadline) {
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [deadline]);

  if (!deadline) {
    return null;
  }
  return Math.max(0, Math.ceil((new Date(deadline).getTime() - (now + offset)) / 1000));
}

/** `mm:ss`, ou `h:mm:ss` a partir de uma hora; `∞` para o prazo sem limite. */
export function formatCountdown(totalSeconds: number): string {
  if (totalSeconds >= UNLIMITED_SECONDS) {
    return '∞';
  }
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}
