import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';

@Controller('health')
export class HealthController {
  @Get()
  // Schema explícito (não um DTO) para o teste de contrato (T11) comparar
  // contra contracts/api.openapi.yaml sem introduzir uma classe só pra isso.
  @ApiOkResponse({
    description: 'API no ar',
    schema: { type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['ok'] } } },
  })
  check() {
    return { status: 'ok' };
  }
}
