// Em produção, cookie sem Secure ou front em HTTP violam o contrato de
// sessão (httpOnly/Secure/SameSite=Lax); a exceção vale só para dev local.
export function assertProductionSafe(nodeEnv: string | undefined, cookieSecure: boolean, frontendOrigin: string): void {
  if (nodeEnv !== 'production') return;

  if (!cookieSecure) {
    throw new Error('COOKIE_SECURE não pode ser false em produção (NODE_ENV=production)');
  }
  if (!frontendOrigin.startsWith('https://')) {
    throw new Error(`FRONTEND_ORIGIN precisa ser https em produção (NODE_ENV=production): ${frontendOrigin}`);
  }
}
