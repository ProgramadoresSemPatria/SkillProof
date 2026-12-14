import { isLoopbackUrl } from './public-url';

const JWT_SECRET_MIN_LENGTH = 32;

// Chave Ed25519 de dev/e2e, que está no repositório (`.env.example` e `setup-e2e.ts`): quem a tem assina
// certificados que a verificação pública aceita como válidos, então produção nunca pode usá-la.
export const DEV_CERT_SIGNING_KEY = 'MC4CAQAwBQYDK2VwBCIEIO9eaGTEv0IJRWBZeco1E6xWFneqQI6nGV3pa8vyCWtI';

// Chave RSA do Open Badges de dev/e2e (AD-016), que está no repositório: quem a tem assina credenciais que conferem
// com a chave publicada, então produção nunca pode usá-la.
export const DEV_OPENBADGES_SIGNING_KEY =
  'MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQCa4QI7d2CE7PLqr6lu5C9DPyxwfl2FGWqQhwy79ecBH/6YnxtttZ/sRZ21jFapwrJdHvafU+3H8szjNRHII2SOczAdOPlQJW5MQym9qr/vcduQvE8oiivTHyFCYo2QdITH86LVfjWCvza8xuz/E0BaWvQMXbvYddl0fTHSEAPTAtjS4SQzntaWJR5ZojVuINY29rsYfMEYvMEPqALAvrMuFzqJS9VGTWA8nid4PxTtUXPo0HeA4IRBs7Xz2WvtZ0yjTvudR0voFyQ8wKgU3W01zt62MJNIbpHC+1JMgl7LHgsr8NIHlQhmiq9YQ3qsjdiNUtmS91NT7+B6xyBgEQkfAgMBAAECggEAA+IeGj2KGhV4Xd/4xrpzhnJSjOUMzcM08ANIBG1mZ79Bw/ezbDWwc2/6WnfvEWVZ4IZ+A/3KlOmTxhQl06p93YQiu0HIW3FJ/nt1NdmK466caMI7uFY7BfPaijBsV10H1m/1uxZWlCKRZkdvZ2EK3hzd/XJxvPhZIC6AtVBA1fDSi6PKuf8yOQYM+3usYfCuX/fIAfonogtML2aFQGhJ3cUGrHKaBsQcRyzCDrEsclYbnqhCgfVp7cGh87NZKKezfXgiVikFx431AykmiyYnsO3H4DsQhH8cuD2H9TkTaG2KnZef6wC2H2K0UeRhT/py3GU1QFdeCtZI3+YPenw55QKBgQDPgxHypDTmRe2LiHpNe3jU699l6onEKrNjVtgVt9/S4z35vah9Pz7eQ3uLBWSVVZU0K8QDcmG5R/BEj0dKVH+slNH2Mujp5YgZ4jlufY/yXDKdMKAdzWY+gqo+gMqK0r0XzxaJU0NrLv2StOHT6tB7l4mqL+mzYOxTGWO/Ju2JdQKBgQC/EYpXFGUr0KA14sODh9+GD4yfBZLOKTLGoaPsOvJ9rO2OaEp2oSIKA5FVqYhu9mmP0hJs+anQWfqe62iiYfIG6I5q8S3YKZNWVbNkfP0Pg4/gvrewcX2YMJDBscvTt7bTuZzmY2ac52+416Md4x8HdpRNdzNlLvdV2lbqylxhwwKBgCj4HLQGHXeVOMgCovrnNLz88LdDbf2v3IjxXWo0Slltig/jlP9dXEEvm5Wf8/LT2chaF7IChC67eEFg9FdFhYuCOk3cUUXUjmFl26bn3WKhN1D3h7U6l0QiMhBzBwoPf0vTFAT6zmW7+k5brfZT9uNf0Msr+Hz01tO1QI891Un9AoGAeSUU8suCrjo0KpZh4ra2udiID5fIEiE7CYgZWEGz2I1Zfe6QMBFQdMr4TjkUwU5Jdh/7AM93pRw39KVMDZFOlKTFD/dlWuZZfecOvEsnZLvE8Pnbm+sJeAJq9fTWSKH2MN5CJi2mNRvk0W0gBmYoGWJM+6T1mFUkC3JJo8q0smMCgYEAqGK2GC2P63y00B1s3jwFKq5QYZUWvW/eRL2yXaxlB0g8mdgM6mc+m+S3h85vqpbSCZxN3hcFTutgddrIKwyoJyk2pHEsxfXrtJ0CPxGAqmM8vpVlRn8RaoiCqVfzx9YmD4XpXyRrBNZ33oj47FP42BfQ2gLpiAY6XCl11Ofab5Y=';

// Chave AES do token do GitHub que está no `.env.example`: quem lê o banco decifra todos os tokens se ela for a de produção.
export const DEV_GITHUB_TOKEN_KEY = 'ZGV2LWtleS1kZXYta2V5LWRldi1rZXktZGV2LWtleSE=';

// Em produção, cookie sem Secure, front em HTTP ou segredo JWT curto violam
// o contrato de sessão (httpOnly/Secure/SameSite=Lax; assinatura difícil de
// forjar); a exceção vale só para dev local.
export function assertProductionSafe(
  nodeEnv: string | undefined,
  cookieSecure: boolean,
  frontendOrigin: string,
  jwtSecret: string,
  certSigningKey?: string,
  publicApiUrl?: string,
  githubTokenKey?: string,
  openBadgesSigningKey?: string,
): void {
  if (nodeEnv !== 'production') return;

  if (!cookieSecure) {
    throw new Error('COOKIE_SECURE não pode ser false em produção (NODE_ENV=production)');
  }
  if (!frontendOrigin.startsWith('https://')) {
    throw new Error(`FRONTEND_ORIGIN precisa ser https em produção (NODE_ENV=production): ${frontendOrigin}`);
  }
  if (jwtSecret.length < JWT_SECRET_MIN_LENGTH) {
    throw new Error(`JWT_SECRET precisa ter ao menos ${JWT_SECRET_MIN_LENGTH} caracteres em produção (NODE_ENV=production)`);
  }
  if (certSigningKey === DEV_CERT_SIGNING_KEY) {
    throw new Error('CERT_SIGNING_KEY não pode ser a chave de dev do repositório em produção (NODE_ENV=production)');
  }
  if (openBadgesSigningKey === DEV_OPENBADGES_SIGNING_KEY) {
    throw new Error('OPENBADGES_SIGNING_KEY não pode ser a chave de dev do repositório em produção (NODE_ENV=production)');
  }
  if (githubTokenKey === DEV_GITHUB_TOKEN_KEY) {
    throw new Error('GITHUB_TOKEN_KEY não pode ser a chave de dev do repositório em produção (NODE_ENV=production)');
  }
  if (publicApiUrl !== undefined && isLoopbackUrl(publicApiUrl)) {
    throw new Error(`PUBLIC_API_URL precisa ser uma URL pública em produção (o GitHub não entrega webhook para localhost) (NODE_ENV=production): ${publicApiUrl}`);
  }
}
