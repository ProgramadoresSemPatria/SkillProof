'use client';

import type { CSSProperties } from 'react';
import { Toaster as SonnerToaster } from 'sonner';

/** Cores do Sonner nos tokens do design (tema escuro); `richColors` liga as variantes de sucesso, erro e aviso. */
const TOAST_COLORS = {
  '--normal-bg': 'var(--color-card)',
  '--normal-text': 'var(--color-fg)',
  '--normal-border': 'var(--color-card-border)',
  '--success-bg': 'var(--color-pass-bg)',
  '--success-text': 'var(--color-pass)',
  '--success-border': 'var(--color-pass-border)',
  '--error-bg': 'var(--color-fail-bg)',
  '--error-text': 'var(--color-fail)',
  '--error-border': 'var(--color-fail-border)',
  '--warning-bg': 'var(--color-warn-bg)',
  '--warning-text': 'var(--color-warn)',
  '--warning-border': 'var(--color-warn-border)',
  fontFamily: 'var(--font-sans)',
} as CSSProperties;

/** Único `Toaster` do app (layout raiz). As mensagens de resultado de ação saem por `toast()`. */
export function Toaster() {
  return <SonnerToaster theme="dark" position="top-center" richColors closeButton style={TOAST_COLORS} />;
}
