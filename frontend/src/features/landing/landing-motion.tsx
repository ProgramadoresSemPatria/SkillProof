'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { type ReactNode, useLayoutEffect, useRef } from 'react';

// O ScrollTrigger é registrado dentro do efeito, depois de checar o `matchMedia`: ao registrar ele já consulta o
// `window.matchMedia`, que o jsdom dos testes não tem.
gsap.registerPlugin(useGSAP);

/**
 * Movimento ao rolar da landing, ligado por atributos nos componentes (que continuam no servidor):
 *
 * - `data-feature="normal|reverse"`: linha texto + tela. A tela (`data-feature-visual`) começa inclinada em 3D e
 *   endireita enquanto a pessoa rola; o texto (`data-feature-part`) desliza do lado oposto. Depois de assentar, a
 *   tela sobe mais um pouco (parallax). É "scrub": a animação segue a rolagem, para frente e para trás.
 * - `data-stagger`: os filhos diretos sobem e aparecem um depois do outro, uma vez.
 * - `data-cards`: os filhos sobem, crescem de leve e aparecem em sequência, uma vez.
 * - `data-bars`: os `data-bar` de dentro se enchem da esquerda, em sequência, uma vez.
 *
 * Com "reduzir movimento" no sistema fica só o fade, sem deslocamento. O hero não passa por aqui: a entrada dele é
 * CSS (`animate-enter`), para o título aparecer sem esperar o JavaScript.
 */
export function LandingMotion({ className, children }: { className?: string; children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);

  // Recarregar a landing volta ao topo (o navegador restauraria a posição); voltar e avançar no histórico seguem como sempre. Com `#seção` na URL, vale a âncora.
  useLayoutEffect(() => {
    const navigation = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type === 'reload' && !window.location.hash) {
      window.history.scrollRestoration = 'manual';
      window.scrollTo(0, 0);
    }
  }, []);

  useGSAP(
    () => {
      // jsdom (testes) não tem matchMedia: sem ele não há como respeitar o "reduzir movimento".
      if (typeof window.matchMedia !== 'function' || !scope.current) {
        return;
      }
      gsap.registerPlugin(ScrollTrigger);
      const root = scope.current;
      const all = <T extends Element = HTMLElement>(selector: string, parent: Element = root) =>
        gsap.utils.toArray<T>(parent.querySelectorAll(selector));
      const mm = gsap.matchMedia();

      mm.add(
        {
          motion: '(prefers-reduced-motion: no-preference)',
          reduce: '(prefers-reduced-motion: reduce)',
          desktop: '(min-width: 64rem)',
        },
        (context) => {
          const reduce = Boolean(context.conditions?.reduce);
          // No celular texto e tela ficam empilhados e colados na borda: o deslize lateral do texto cortaria as
          // letras na margem, então lá ele só sobe.
          const slide = context.conditions?.desktop ? 48 : 0;

          all('[data-feature]').forEach((row) => {
            const dir = row.dataset.feature === 'reverse' ? -1 : 1;
            const parts = all('[data-feature-part]', row);
            const visuals = all('[data-feature-visual]', row);

            if (reduce) {
              gsap.from([...parts, ...visuals], {
                opacity: 0,
                duration: 0.4,
                scrollTrigger: { trigger: row, start: 'top 78%', once: true },
              });
              return;
            }

            gsap.fromTo(
              parts,
              { opacity: 0, x: -slide * dir, y: 24 },
              {
                opacity: 1,
                x: 0,
                y: 0,
                ease: 'none',
                scrollTrigger: { trigger: row, start: 'top 90%', end: 'top 45%', scrub: 0.6 },
              },
            );
            gsap.fromTo(
              visuals,
              { opacity: 0.25, scale: 0.82, y: 90, rotateX: 16, rotateY: -14 * dir, transformOrigin: '50% 100%' },
              {
                opacity: 1,
                scale: 1,
                y: 0,
                rotateX: 0,
                rotateY: 0,
                ease: 'none',
                scrollTrigger: { trigger: row, start: 'top 95%', end: 'center 55%', scrub: 0.8 },
              },
            );
            gsap.to(visuals, {
              yPercent: -6,
              ease: 'none',
              scrollTrigger: { trigger: row, start: 'center 55%', end: 'bottom top', scrub: true },
            });
          });

          all('[data-stagger]').forEach((group) => {
            gsap.from(group.children, {
              opacity: 0,
              y: reduce ? 0 : 28,
              duration: reduce ? 0.4 : 0.9,
              ease: 'power3.out',
              stagger: reduce ? 0 : 0.1,
              scrollTrigger: { trigger: group, start: 'top 85%', once: true },
            });
          });

          all('[data-cards]').forEach((group) => {
            gsap.from(group.children, {
              opacity: 0,
              y: reduce ? 0 : 40,
              scale: reduce ? 1 : 0.96,
              duration: reduce ? 0.4 : 0.95,
              ease: 'power3.out',
              stagger: reduce ? 0 : 0.08,
              scrollTrigger: { trigger: group, start: 'top 85%', once: true },
            });
          });

          if (!reduce) {
            all('[data-bars]').forEach((group) => {
              gsap.from(all('[data-bar]', group), {
                scaleX: 0,
                transformOrigin: '0% 50%',
                duration: 0.9,
                ease: 'power3.out',
                stagger: 0.08,
                scrollTrigger: { trigger: group, start: 'top 80%', once: true },
              });
            });
          }
        },
      );

      // A Fraunces chega depois do primeiro desenho e muda a altura dos títulos: recalcula onde cada gatilho fica.
      let active = true;
      void document.fonts?.ready.then(() => {
        if (active) {
          ScrollTrigger.refresh();
        }
      });

      return () => {
        active = false;
        mm.revert();
      };
    },
    { scope },
  );

  return (
    <div ref={scope} className={className}>
      {children}
    </div>
  );
}
