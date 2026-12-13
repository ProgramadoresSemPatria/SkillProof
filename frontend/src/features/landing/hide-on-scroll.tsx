'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

const TOP_ZONE = 80;
const MIN_DELTA = 12; // ignora tremida de trackpad: só reage a um movimento claro
const IDLE_MS = 4000;
const REVEAL_ZONE = 90; // px do topo da janela: o mouse aqui chama a barra de volta, onde ela ficaria

/**
 * Barra fixa que some ao rolar para baixo, volta ao rolar para cima e aparece no topo da página. Com mouse, também
 * some depois de IDLE_MS sem movimento, rolagem ou tecla, e volta quando o ponteiro passa pela faixa onde ela ficaria.
 */
export function HideOnScroll({ className, children }: { className?: string; children: ReactNode }) {
  // Por que está escondida: a ociosidade sobe devagar e some aos poucos; a rolagem, mais rápido, para não ficar para trás do conteúdo.
  const [hidden, setHidden] = useState<false | 'scroll' | 'idle'>(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (y < TOP_ZONE) setHidden(false);
      else if (Math.abs(y - last) >= MIN_DELTA) setHidden(y > last ? 'scroll' : false);
      // `last` só anda quando houve movimento claro, para vários passos pequenos na mesma direção somarem.
      if (y < TOP_ZONE || Math.abs(y - last) >= MIN_DELTA) last = y;
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    // Ociosidade só com mouse: no toque não há ponteiro para chamar a barra de volta.
    const hasMouse = window.matchMedia?.('(hover: hover)').matches ?? false;
    let pointerY = Infinity;
    let timer = 0;
    const arm = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        // Ponteiro na faixa da barra ou foco dentro dela: ainda está em uso, espera mais um ciclo.
        if (pointerY <= REVEAL_ZONE || ref.current?.contains(document.activeElement)) arm();
        else setHidden('idle');
      }, IDLE_MS);
    };
    const onActivity = (event: Event) => {
      if (event instanceof MouseEvent) {
        pointerY = event.clientY;
        if (pointerY <= REVEAL_ZONE) setHidden(false);
      }
      arm();
    };
    const events = ['mousemove', 'keydown', 'scroll'] as const;
    if (hasMouse) {
      events.forEach((name) => window.addEventListener(name, onActivity, { passive: true }));
      arm();
    }
    return () => {
      window.removeEventListener('scroll', onScroll);
      events.forEach((name) => window.removeEventListener(name, onActivity));
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    // `inert` tira a barra escondida do foco do teclado e do ponteiro.
    <header
      ref={ref}
      inert={hidden !== false}
      className={`${className ?? ''} will-change-transform motion-reduce:transition-none ${
        // Saída lenta e que desacelera ao chegar; a entrada é um pouco mais curta, para a barra estar ali quando a pessoa a procura.
        hidden === 'idle'
          ? '-translate-y-[calc(100%+1.5rem)] opacity-0 [transition:transform_1400ms_cubic-bezier(0.45,0,0.15,1),opacity_1100ms_ease-in-out]'
          : hidden
            ? '-translate-y-[calc(100%+1rem)] opacity-0 transition-[transform,opacity] duration-[750ms] ease-[cubic-bezier(0.4,0,0.2,1)]'
            : 'transition-[transform,opacity] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
      }`}
    >
      {children}
    </header>
  );
}
