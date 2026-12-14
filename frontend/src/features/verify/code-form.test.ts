import { describe, expect, it } from 'vitest';
import { normalizeCode } from './code-form';

describe('normalizeCode', () => {
  it.each([
    ['skp-k5z9-b1p2', 'SKP-K5Z9-B1P2'],
    ['  SKP K5Z9 B1P2 ', 'SKP-K5Z9-B1P2'],
    ['SKPK5Z9B1P2', 'SKP-K5Z9-B1P2'],
    ['SKP–K5Z9–B1P2', 'SKP-K5Z9-B1P2'],
    ['SKP-K5Z9-BIP2', 'SKP-K5Z9-B1P2'],
    ['SKP-K5Z9-B0P2', 'SKP-K5Z9-B0P2'],
    ['nada', 'NADA'],
  ])('%s -> %s', (raw, expected) => {
    expect(normalizeCode(raw)).toBe(expected);
  });
});
