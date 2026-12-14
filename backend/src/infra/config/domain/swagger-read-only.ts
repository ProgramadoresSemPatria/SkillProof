// Em produção, /v1/docs fica só leitura (sem "try it out" na UI);
// localmente os métodos continuam liberados. Pura pra testar sem subir a
// app inteira com NODE_ENV=production (que dispara assertProductionSafe).
export function swaggerSubmitMethods(nodeEnv: string | undefined): string[] | undefined {
  return nodeEnv === 'production' ? [] : undefined;
}
