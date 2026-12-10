// Schema Swagger só com o shape de topo do `Me` (contracts/api.openapi.yaml),
// reaproveitado por signup/login/me (T11). Propriedades aninhadas (user,
// activeAttempt, ...) ficam como `{}` de propósito: o teste de contrato só
// cobre o nível raiz, não duplica o schema inteiro do YAML aqui.
export const meResponseSchema = {
  type: 'object',
  required: ['user', 'github', 'activeAttempt', 'cooldownUntil', 'certificate', 'eligibility', 'serverTime'],
  properties: {
    user: {},
    github: {},
    activeAttempt: {},
    cooldownUntil: {},
    certificate: {},
    eligibility: {},
    serverTime: {},
  },
};
