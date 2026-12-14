'use client';

import { useEffect, useRef, useState } from 'react';

const DURATION_MS = 1100;

/**
 * Número que sobe de 0 até o valor quando a faixa entra na tela, uma vez. O texto de partida já é o final, então
 * sem JavaScript (ou com "reduzir movimento") a página mostra o valor certo; valores sem dígito (`∞`) não animam.
 */
export function CountUp({
  value,
  delay = 0,
  duration = DURATION_MS,
  rootMargin,
}: {
  value: string;
  /** Espera em ms depois de entrar na tela, para contar em sequência com outras barras. */
  delay?: number;
  duration?: number;
  /** Quando a faixa conta como "na tela"; o padrão é a borda da janela. */
  rootMargin?: string;
}) {
  const match = /^(\d+)(.*)$/.exec(value);
  const target = match ? Number(match[1]) : null;
  const rest = match?.[2] ?? '';
  const ref = useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = useState(target);

  useEffect(() => {
    const el = ref.current;
    if (!el || target === null || typeof IntersectionObserver === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      const start = performance.now() + delay;
      const tick = () => {
        const progress = Math.min(Math.max((performance.now() - start) / duration, 0), 1);
        setCurrent(Math.round(target * (1 - (1 - progress) ** 3)));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      setCurrent(0);
      frame = requestAnimationFrame(tick);
    }, { rootMargin });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, delay, duration, rootMargin]);

  return (
    <span ref={ref} className="tabular-nums">
      {target === null ? value : `${current}${rest}`}
    </span>
  );
}
