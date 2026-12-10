export interface AppConfig {
  port: number;
  demoMode: boolean;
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
  return { port, demoMode: demo === 'true' };
}
