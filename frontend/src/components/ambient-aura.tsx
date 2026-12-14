/**
 * Luz difusa atrás da página inteira (landing e telas logadas). O vidro curva o que está atrás dele; sobre o fundo chapado não há o que curvar
 * (a própria documentação manda usar cartão comum nesse caso). São gradientes (o vidro repinta fundos, não filtros).
 * As cores vêm dos tokens, então o tema claro a suaviza sozinho.
 */
// dur/dx/dy: a deriva lenta de cada mancha (só com `calm`); durações diferentes para elas não andarem juntas.
const BLOBS = [
  { className: 'top-[-4%] left-[-12%] size-[760px]', color: 'var(--color-purple)', alpha: 55, dur: 46, dx: '70px', dy: '50px' },
  { className: 'top-[14%] right-[-16%] size-[680px]', color: 'var(--color-brand-green)', alpha: 32, dur: 58, dx: '-60px', dy: '70px' },
  { className: 'top-[38%] left-[-14%] size-[720px]', color: 'var(--color-purple)', alpha: 45, dur: 52, dx: '80px', dy: '-60px' },
  { className: 'top-[62%] right-[-12%] size-[760px]', color: 'var(--color-lilac)', alpha: 42, dur: 62, dx: '-70px', dy: '-50px' },
  { className: 'top-[84%] left-[8%] size-[640px]', color: 'var(--color-brand-green)', alpha: 30, dur: 40, dx: '60px', dy: '-70px' },
] as const;

/** `calm`: cores com pouco mais da metade da intensidade e uma deriva bem lenta (telas logadas, login e cadastro). */
export function AmbientAura({ calm = false }: { calm?: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {BLOBS.map(({ className, color, alpha, dur, dx, dy }) => (
        <div
          key={className}
          className={`absolute rounded-full ${className} ${calm ? 'aura-drift' : ''}`}
          style={{
            background: `radial-gradient(in oklch closest-side, color-mix(in oklab, ${color} ${calm ? Math.round(alpha * 0.55) : alpha}%, transparent), transparent)`,
            ...(calm ? { '--aura-dur': `${dur}s`, '--aura-dx': dx, '--aura-dy': dy } : {}),
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
