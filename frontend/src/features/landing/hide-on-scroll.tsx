'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { GLASS } from '@/components/glass';
import { GlassCard } from '@/components/liquid-glass/glass-card';

const TOP_ZONE = 80;
const MIN_DELTA = 12; // ignora tremida de trackpad: só reage a um movimento claro
// Vidro da barra: o mesmo transparente dos cartões; ao rolar para cima ele ganha tinta e frost, para o texto de trás não brigar com o menu.
const GLASS_RAISED = { tint: 0.6, blur: 6, optics: { dark: { tint: 0.72 } } } as const;
const IDLE_MS = 4000;
const RAISED_MS = 1200; // quanto tempo a barra fica em destaque depois do último passo da rolagem para cima
const REVEAL_ZONE = 90; // px do topo da janela: o mouse aqui chama a barra de volta, onde ela ficaria

/**
 * Barra fixa que some ao rolar para baixo, volta ao rolar para cima e aparece no topo da página. Com mouse, também
 * some depois de IDLE_MS sem movimento, rolagem ou tecla, e volta quando o ponteiro passa pela faixa onde ela ficaria.
 */
export function HideOnScroll({ className, children }: { className?: string; children: ReactNode }) {
  // Por que está escondida: na ociosidade a barra sobe devagar até sair da tela; na rolagem sobe mais rápido, para não ficar para trás do conteúdo. Só desliza (sem opacidade: o vidro é WebGL e muda de aparência sob `opacity`). No Tailwind 4 o `-translate-y-*` usa a propriedade `translate`, não `transform`: é ela que tem de estar na transição.
  const [hidden, setHidden] = useState<false | 'scroll' | 'idle'>(false);
  const [raised, setRaised] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    let raisedTimer = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (y < TOP_ZONE) setHidden(false);
      else if (Math.abs(y - last) >= MIN_DELTA) {
        setHidden(y > last ? 'scroll' : false);
        // Rolando para cima a barra volta em destaque; para de rolar, ela assenta.
        window.clearTimeout(raisedTimer);
        setRaised(y < last);
        if (y < last) raisedTimer = window.setTimeout(() => setRaised(false), RAISED_MS);
      }
      if (y < TOP_ZONE) setRaised(false);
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
      // Com a barra escondida ela fica `inert`: sem isto, quem navega por teclado não alcançaria o menu.
      if (event instanceof KeyboardEvent) setHidden(false);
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
      window.clearTimeout(raisedTimer);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    // `inert` tira a barra escondida do foco do teclado e do ponteiro. Com "reduzir movimento" a transição só fica mais curta: sem ela a barra sumiria de repente.
    <header
      ref={ref}
      data-raised={raised}
      inert={hidden !== false}
      className={`${className ?? ''} will-change-[translate] ${
        // `visibility` vira `hidden` só no fim da subida (atraso), para a sombra do vidro não ficar na borda de cima; ao voltar, é imediato.
        hidden === 'idle'
          ? 'invisible -translate-y-[calc(100%+1.5rem)] [transition:translate_1600ms_cubic-bezier(0.4,0,0.2,1),visibility_0s_linear_1600ms] motion-reduce:[transition:translate_400ms_ease-out,visibility_0s_linear_400ms]'
          : hidden
            ? 'invisible -translate-y-[calc(100%+1rem)] [transition:translate_750ms_cubic-bezier(0.4,0,0.2,1),visibility_0s_linear_750ms] motion-reduce:[transition:translate_300ms_ease-out,visibility_0s_linear_300ms]'
            : 'transition-[translate] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-[250ms]'
      }`}
    >
      {/* `live` repinta o fundo a cada quadro, porque o conteúdo rola por trás da barra. */}
      <GlassCard {...(raised ? GLASS_RAISED : GLASS)} live className="mx-auto max-w-[1200px] rounded-full">
        {children}
      </GlassCard>
    </header>
  );
}
