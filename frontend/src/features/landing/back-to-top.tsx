'use client';

import { GlassButton } from '@/components/liquid-glass/glass-button';

/** "Voltar ao topo" do rodapé: seta para cima + rótulo; rola suave, ou direto com "reduzir movimento". */
export function BackToTop({ label }: { label: string }) {
  return (
    <GlassButton
      size="sm"
      className="font-semibold"
      onClick={() => {
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      }}
      icon={
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" focusable="false">
          <path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      }
    >
      {label}
    </GlassButton>
  );
}
