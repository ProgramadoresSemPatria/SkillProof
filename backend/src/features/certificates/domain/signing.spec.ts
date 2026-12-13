import { generateKeyPairSync, sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  canonicalize,
  CODE_PATTERN,
  generateCertificateCode,
  hashPayload,
  signPayload,
  verifyPayload,
} from './signing';

const payload = {
  code: 'SKP-AB12-CD34',
  name: 'Ana Souza',
  role: 'FULL_STACK',
  scores: { theory: 80, challenge: 90, defense: 75, final: 82 },
  issuedAt: '2026-06-01T12:00:00.000Z',
  repoUrl: 'https://github.com/ana/skillproof-abc',
  finalSha: 'a'.repeat(40),
};

describe('certificate signing', () => {
  it('CERT-02 recusa Unicode malformado em chaves e valores, mas aceita pares válidos', () => {
    expect(() => canonicalize({ nested: ['\uD800'] })).toThrow();
    expect(() => canonicalize({ ['\uDC00']: 1 })).toThrow();
    expect(canonicalize({ nome: '😀' })).toBe('{"nome":"😀"}');
  });

  it('CERT-01 gera código SKP-XXXX-XXXX não sequencial', () => {
    const codes = Array.from({ length: 200 }, generateCertificateCode);
    expect(codes.every((c) => CODE_PATTERN.test(c))).toBe(true);
    expect(new Set(codes).size).toBe(200);
    expect(codes).not.toEqual([...codes].sort());
  });

  it('CERT-02 o payload canônico é igual byte a byte, qualquer que seja a ordem das chaves', () => {
    const reordered = {
      finalSha: payload.finalSha,
      repoUrl: payload.repoUrl,
      issuedAt: payload.issuedAt,
      scores: { final: 82, defense: 75, challenge: 90, theory: 80 },
      role: payload.role,
      name: payload.name,
      code: payload.code,
    };
    expect(canonicalize(reordered)).toBe(canonicalize(payload));
    expect(hashPayload(canonicalize(reordered))).toBe(hashPayload(canonicalize(payload)));
  });

  it('CERT-02 segue o JCS: chaves ordenadas, sem espaços e strings escapadas', () => {
    expect(canonicalize({ b: [1, 'é', null, true], a: { d: 1.5, c: 'x"y' } })).toBe(
      '{"a":{"c":"x\\"y","d":1.5},"b":[1,"é",null,true]}',
    );
  });

  it('CERT-02 o hash é SHA-256 em hexadecimal', () => {
    expect(hashPayload('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('CERT-02/VER-02 recusa chave e assinatura P-256', () => {
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
    const canonical = canonicalize(payload);
    expect(() => signPayload(canonical, privateKey)).toThrow(/Ed25519/);
    const signature = sign('sha256', Buffer.from(canonical), privateKey).toString('base64url');
    expect(verifyPayload(canonical, signature, publicKey)).toBe(false);
  });

  it('VER-02 a assinatura confere e falha com payload alterado ou chave alheia', () => {
    const { privateKey, publicKey } = generateKeyPairSync('ed25519');
    const canonical = canonicalize(payload);
    const signature = signPayload(canonical, privateKey);

    expect(verifyPayload(canonical, signature, publicKey)).toBe(true);
    expect(
      verifyPayload(canonicalize({ ...payload, scores: { ...payload.scores, final: 99 } }), signature, publicKey),
    ).toBe(false);
    expect(verifyPayload(canonical, signature, generateKeyPairSync('ed25519').publicKey)).toBe(false);
    expect(verifyPayload(canonical, 'não-é-assinatura', publicKey)).toBe(false);
  });
});
