'use client';

import type { ComponentPropsWithoutRef, MouseEvent } from 'react';

/**
 * Rola até a seção e deixa o conteúdo dela no meio da tela. O CSS (`scroll-margin`) só alinha pelo topo e as seções
 * têm alturas e respiros diferentes, então a conta é feita aqui, em cima do conteúdo (o primeiro filho da seção).
 * Se o conteúdo for mais alto que a tela, alinha o começo dele com uma folga. Sem JavaScript, o `href` ainda funciona.
 */
const TOP_GAP = 24;

function scrollToSection(event: MouseEvent<HTMLAnchorElement>, href: string) {
  const section = document.getElementById(href.slice(1));
  if (!section) return;
  const content = section.firstElementChild ?? section;
  const rect = content.getBoundingClientRect();
  // O header é fixo: centraliza na área visível abaixo dele.
  const headerHeight = document.querySelector('header')?.getBoundingClientRect().height ?? 0;
  const visible = window.innerHeight - headerHeight;
  const offset = headerHeight + (rect.height >= visible - TOP_GAP * 2 ? TOP_GAP : (visible - rect.height) / 2);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  event.preventDefault();
  window.scrollTo({ top: rect.top + window.scrollY - offset, behavior: reduced ? 'auto' : 'smooth' });
  history.pushState(null, '', href);
}

export function SectionLink({ href, onClick, ...rest }: ComponentPropsWithoutRef<'a'> & { href: `#${string}` }) {
  return (
    <a
      {...rest}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        // Cmd/Ctrl/Shift/Alt e o botão do meio ficam com o navegador (abrir em outra aba, por exemplo).
        const plainClick = event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
        if (plainClick && !event.defaultPrevented) scrollToSection(event, href);
      }}
    />
  );
}
