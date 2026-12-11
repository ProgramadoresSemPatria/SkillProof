import { assertProductionSafe } from './domain/production-safety';
import { parseOrigin } from './domain/origin';

export interface AppConfig {
  port: number;
  demoMode: boolean;
  jwtSecret: string;
  frontendOrigin: string;
  cookieSecure: boolean;
  github: { clientId: string; clientSecret: string; callbackUrl: string; tokenKey: Buffer };
  /** Conexão direta do pg-boss: sessão longa e advisory lock não passam pelo pooler. */
  jobsDatabaseUrl: string;
}

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];
  if (!value) {
    throw new Error(`${name} é obrigatório`);
  }
  return value;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const port = Number(env.PORT ?? 3001);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`PORT inválida: ${env.PORT}`);
  }
  const demo = env.DEMO_MODE ?? 'false';
  if (demo !== 'true' && demo !== 'false') {
    throw new Error(`DEMO_MODE deve ser true ou false: ${env.DEMO_MODE}`);
  }

  const jwtSecret = env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET é obrigatório');
  }

  const frontendOriginRaw = env.FRONTEND_ORIGIN;
  if (!frontendOriginRaw) {
    throw new Error('FRONTEND_ORIGIN é obrigatório');
  }
  const frontendOrigin = parseOrigin(frontendOriginRaw);
  if (!frontendOrigin) {
    throw new Error(`FRONTEND_ORIGIN inválida (precisa ser uma origem http/https sem path/query/fragment): ${frontendOriginRaw}`);
  }

  const cookieSecureRaw = env.COOKIE_SECURE ?? 'true';
  if (cookieSecureRaw !== 'true' && cookieSecureRaw !== 'false') {
    throw new Error(`COOKIE_SECURE deve ser true ou false: ${env.COOKIE_SECURE}`);
  }
  const cookieSecure = cookieSecureRaw === 'true';

  assertProductionSafe(env.NODE_ENV, cookieSecure, frontendOrigin, jwtSecret);

  // Chave AES-256-GCM do token do GitHub (GH-02): 32 bytes em base64.
  const tokenKey = Buffer.from(required(env, 'GITHUB_TOKEN_KEY'), 'base64');
  if (tokenKey.length !== 32) {
    throw new Error('GITHUB_TOKEN_KEY deve ter 32 bytes em base64');
  }

  return {
    port,
    demoMode: demo === 'true',
    jwtSecret,
    frontendOrigin,
    cookieSecure,
    github: {
      clientId: required(env, 'GITHUB_CLIENT_ID'),
      clientSecret: required(env, 'GITHUB_CLIENT_SECRET'),
      callbackUrl: required(env, 'GITHUB_CALLBACK_URL'),
      tokenKey,
    },
    jobsDatabaseUrl: required(env, 'DATABASE_URL_UNPOOLED'),
  };
}
