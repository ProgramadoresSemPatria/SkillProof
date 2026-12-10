// Schema Swagger pro formato RFC 9457 (contracts/api.openapi.yaml#/components/schemas/Problem).
// Reaproveitado por todo @ApiResponse de erro; propriedades sem tipo
// detalhado de propósito, igual a `meResponseSchema` (T11 não duplica o
// schema inteiro, só os campos de topo).
export const problemSchema = {
  type: 'object',
  required: ['type', 'title', 'status', 'code'],
  properties: {
    type: {},
    title: {},
    status: {},
    code: {},
    detail: {},
    instance: {},
    details: {},
  },
};
