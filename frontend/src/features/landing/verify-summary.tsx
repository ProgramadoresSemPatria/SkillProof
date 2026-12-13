'use client';

import { GlassButton } from '@/components/liquid-glass/glass-button';

// Client pelo mesmo motivo do StartButton: o GlassButton `asChild` precisa do elemento criado aqui, não vindo do servidor.
export function VerifySummary({ label }: { label: string }) {
  return (
    <GlassButton asChild size="lg" className="font-bold">
      <summary className="list-none [&::-webkit-details-marker]:hidden">{label}</summary>
    </GlassButton>
  );
}
