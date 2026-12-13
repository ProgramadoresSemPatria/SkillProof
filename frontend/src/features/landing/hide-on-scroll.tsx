'use client';

import { type ReactNode, useEffect, useState } from 'react';

const TOP_ZONE = 80;
const MIN_DELTA = 6;

/** Barra fixa que some ao rolar para baixo e volta ao rolar para cima (e sempre aparece no topo da página). */
export function HideOnScroll({ className, children }: { className?: string; children: ReactNode }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < TOP_ZONE) setHidden(false);
      else if (Math.abs(y - last) >= MIN_DELTA) setHidden(y > last);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    // `inert` tira a barra escondida do foco do teclado; ao tabular de volta para ela, o `focus-within` a mostra.
    <header
      inert={hidden}
      className={`${className ?? ''} transition-transform duration-300 ease-out motion-reduce:transition-none ${
        hidden ? '-translate-y-[calc(100%+1rem)]' : ''
      }`}
    >
      {children}
    </header>
  );
}
