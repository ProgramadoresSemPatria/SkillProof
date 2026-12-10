'use client';

import { Toaster as SonnerToaster } from 'sonner';

/**
 * Único `Toaster` do app (layout raiz), no canto superior direito. O visual de cada toast vem de
 * `lib/notify.tsx` (modo `unstyled`, com os tokens de cor do projeto).
 */
export function Toaster() {
  return <SonnerToaster theme="dark" position="top-right" closeButton />;
}
