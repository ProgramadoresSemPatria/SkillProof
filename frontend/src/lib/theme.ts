export type Theme = 'dark' | 'light';

export const THEME_KEY = 'skillproof:theme';

/** Roda no `<head>`, antes da pintura: sem isso a página piscaria no escuro antes de trocar para o tema salvo. */
export const THEME_INIT_SCRIPT = `try{document.documentElement.dataset.theme=localStorage.getItem('${THEME_KEY}')==='light'?'light':'dark'}catch(e){}`;

// shortcut: sem `prefers-color-scheme`; o design só existia escuro, então quem nunca escolheu continua no escuro. Troque se o produto passar a seguir o sistema.
const toTheme = (value: string | null | undefined): Theme => (value === 'light' ? 'light' : 'dark');

const listeners = new Set<() => void>();

export function getTheme(): Theme {
  return toTheme(document.documentElement.dataset.theme);
}

export function setTheme(theme: Theme): void {
  // Avisa quem escuta só depois de gravar: na transição o callback roda um quadro depois, e avisar antes deixaria a chave com o valor velho.
  const apply = () => {
    document.documentElement.dataset.theme = theme;
    listeners.forEach((notify) => notify());
  };
  // A troca vira uma cortina em degradê da esquerda para a direita (CSS `theme-wipe`); sem o recurso, ou com "reduzir movimento", troca direto.
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (document.startViewTransition && !reduced) document.startViewTransition(apply);
  else apply();
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Armazenamento bloqueado (modo privado): o tema vale só até recarregar.
  }
}

/** Para `useSyncExternalStore`: avisa a troca feita aqui e a feita em outra aba. */
export function subscribeTheme(notify: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_KEY) return;
    document.documentElement.dataset.theme = toTheme(event.newValue);
    notify();
  };
  listeners.add(notify);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener('storage', onStorage);
  };
}
