import type { KeyObject } from 'node:crypto';
import { type JWTPayload, jwtVerify, SignJWT } from 'jose';
import type { OpenBadgeCredential, OpenBadgeUrls } from './openbadge';

/**
 * VC-JWT do Open Badges 3.0 (P3-02, P3-07, AD-016): RS256 com a chave RSA própria do Open Badges, não a Ed25519 do
 * certificado. A credencial é o próprio payload, sem claim `vc` (§8.2.4.1 da spec da 1EdTech), e o cabeçalho leva
 * só `alg`, `typ` e `kid` (§8.2.3).
 */

const ALG = 'RS256';
const TYP = 'JWT';

/** URL pública da chave do Open Badges em JWK; é o `kid` do cabeçalho. */
export const openBadgesKeyUrl = (urls: OpenBadgeUrls) =>
  `${urls.publicApiUrl}/.well-known/skillproof-openbadges-key`;

const toSeconds = (iso: string) => Math.floor(Date.parse(iso) / 1000);

export async function signCredential(
  credential: OpenBadgeCredential,
  privateKey: KeyObject,
  urls: OpenBadgeUrls,
): Promise<string> {
  if (privateKey.type !== 'private' || privateKey.asymmetricKeyType !== 'rsa') {
    throw new Error('O VC-JWT do Open Badges exige uma chave privada RSA');
  }
  return new SignJWT({ ...credential })
    .setProtectedHeader({ alg: ALG, typ: TYP, kid: openBadgesKeyUrl(urls) })
    .setIssuer(credential.issuer.id)
    .setSubject(credential.credentialSubject.id)
    .setJti(credential.id)
    .setNotBefore(toSeconds(credential.validFrom))
    .setExpirationTime(toSeconds(credential.validUntil))
    .sign(privateKey);
}

/** Confere assinatura, `alg`, `typ`, `nbf` e `exp`; lança se algum falhar. */
export async function verifyCredential(jwt: string, publicKey: KeyObject): Promise<JWTPayload> {
  const { payload } = await jwtVerify(jwt, publicKey, { algorithms: [ALG], typ: TYP });
  return payload;
}
