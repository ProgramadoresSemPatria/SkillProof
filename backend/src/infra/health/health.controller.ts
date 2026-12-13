import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiResponse } from '@nestjs/swagger';
import { officialContract } from '../../common/openapi-contract';

@Controller('health')
export class HealthController {
  @Get()
  // Schema explícito (não um DTO) para o teste de contrato (T11) comparar
  // contra contracts/api.openapi.yaml sem introduzir uma classe só pra isso.
  @ApiOkResponse({
    description: 'API no ar',
    schema: { type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['ok'] } } },
  })
  @ApiResponse({ status: 503, ...officialContract.components.responses.ServiceUnavailable })
  check() {
    return { status: 'ok' };
  }
}
