'use client';

import { type ReactNode, useEffect, useState } from 'react';

const TOP_ZONE = 80;
const MIN_DELTA = 12; // ignora tremida de trackpad: só reage a um movimento claro

/** Barra fixa que some ao rolar para baixo e volta ao rolar para cima (e sempre aparece no topo da página). */
export function HideOnScroll({ className, children }: { className?: string; children: ReactNode }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (y < TOP_ZONE) setHidden(false);
      else if (Math.abs(y - last) >= MIN_DELTA) setHidden(y > last);
      // `last` só anda quando houve movimento claro, para vários passos pequenos na mesma direção somarem.
      if (y < TOP_ZONE || Math.abs(y - last) >= MIN_DELTA) last = y;
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    // `inert` tira a barra escondida do foco do teclado; ao tabular de volta para ela, o `focus-within` a mostra.
    <header
      inert={hidden}
      className={`${className ?? ''} will-change-transform motion-reduce:transition-none ${
        // Saída lenta e que desacelera ao chegar; a entrada é um pouco mais curta, para a barra estar ali quando a pessoa a procura.
        hidden
          ? '-translate-y-[calc(100%+1rem)] opacity-0 transition-[transform,opacity] duration-[750ms] ease-[cubic-bezier(0.4,0,0.2,1)]'
          : 'transition-[transform,opacity] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
      }`}
    >
      {children}
    </header>
  );
}
