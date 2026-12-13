/**
 * Luz difusa atrás da página inteira (landing e telas logadas). O vidro curva o que está atrás dele; sobre o fundo chapado não há o que curvar
 * (a própria documentação manda usar cartão comum nesse caso). São gradientes (o vidro repinta fundos, não filtros).
 * As cores vêm dos tokens, então o tema claro a suaviza sozinho.
 */
const BLOBS = [
  { className: 'top-[-4%] left-[-12%] size-[760px]', color: 'var(--color-purple)', alpha: 55 },
  { className: 'top-[14%] right-[-16%] size-[680px]', color: 'var(--color-brand-green)', alpha: 32 },
  { className: 'top-[38%] left-[-14%] size-[720px]', color: 'var(--color-purple)', alpha: 45 },
  { className: 'top-[62%] right-[-12%] size-[760px]', color: 'var(--color-lilac)', alpha: 42 },
  { className: 'top-[84%] left-[8%] size-[640px]', color: 'var(--color-brand-green)', alpha: 30 },
] as const;

export function AmbientAura() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {BLOBS.map(({ className, color, alpha }) => (
        <div
          key={className}
          className={`absolute rounded-full ${className}`}
          style={{ background: `radial-gradient(in oklch closest-side, color-mix(in oklab, ${color} ${alpha}%, transparent), transparent)` }}
        />
      ))}
    </div>
  );
}
