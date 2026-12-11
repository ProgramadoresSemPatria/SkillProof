import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

// GH-02: token do GitHub em AES-256-GCM, guardado como iv(12) | tag(16) | cifra.
const IV_BYTES = 12;
const TAG_BYTES = 16;

export function encryptToken(token: string, key: Buffer): Uint8Array<ArrayBuffer> {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return new Uint8Array(Buffer.concat([iv, cipher.getAuthTag(), encrypted]));
}

export function decryptToken(stored: Uint8Array, key: Buffer): string {
  const data = Buffer.from(stored);
  const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, IV_BYTES));
  decipher.setAuthTag(data.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
  return Buffer.concat([decipher.update(data.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]).toString('utf8');
}
