import { describe, expect, it } from 'vitest';
import { fillSteps } from '../../challenge/domain/provision';
import { loadChallengeContent, loadRunContent } from '../sources/challenge-content';

describe('loadChallengeContent', () => {
  it('DEMO-04 no modo demo todas as trilhas usam o desafio fácil de content/demo', () => {
    const demo = loadChallengeContent('AI_ENGINEER', true);
    expect(demo.dir).toBe('demo');
    expect(loadChallengeContent('DATA_ENGINEER', true)).toBe(demo);
    expect(demo.steps).toHaveLength(3);
    expect(loadChallengeContent('AI_ENGINEER', false).dir).toBe('ai-engineer');
  });

  it('DEMO-04 o repositório já criado decide o conteúdo, não o modo atual', () => {
    expect(loadRunContent('AI_ENGINEER', 'skillproof-demo-ab12', false).dir).toBe('demo');
    expect(loadRunContent('AI_ENGINEER', 'skillproof-ai-engineer-ab12', true).dir).toBe('ai-engineer');
    expect(loadRunContent('AI_ENGINEER', null, true).dir).toBe('demo');
    expect(loadRunContent('AI_ENGINEER', null, false).dir).toBe('ai-engineer');
  });

  it('DEMO-04 os marcadores das instruções do demo têm valor em toda variante', () => {
    const demo = loadChallengeContent('FULL_STACK', true);
    for (const variant of demo.variants) {
      for (const step of demo.steps) {
        expect(() => fillSteps(step.instructions.pt, variant, 'seed')).not.toThrow();
        expect(() => fillSteps(step.instructions.en, variant, 'seed')).not.toThrow();
      }
    }
  });
});
