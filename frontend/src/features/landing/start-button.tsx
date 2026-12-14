'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { GlassButton } from '@/components/liquid-glass/glass-button';

// Client porque o GlassButton `asChild` exige um elemento de verdade (Children.only); um <Link> vindo do servidor chega como referência e quebra.
/** "Começar certificação": botão de vidro tingido de roxo que continua sendo um link de verdade (`asChild`). */
export function StartButton({ children }: { children: ReactNode }) {
  return (
    <GlassButton asChild material="tinted" size="lg" className="bg-purple font-bold text-white">
      <Link href="/signup">{children}</Link>
    </GlassButton>
  );
}
