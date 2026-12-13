import { Controller, Get, Header } from '@nestjs/common';
import { ApiContract } from '../../../common/openapi-contract';
import { SigningKeyService } from '../services/signing-key.service';

/** CERT-03: chave pública de verificação numa URL fixa, fora do /v1 (ver `create-app.ts`). */
@Controller('.well-known')
export class SigningKeyController {
  constructor(private readonly keys: SigningKeyService) {}

  @Get('skillproof-signing-key')
  @Header('Content-Type', 'application/jwk+json')
  @Header('Cache-Control', 'public, max-age=3600')
  @ApiContract('/.well-known/skillproof-signing-key', 'get')
  get() {
    return this.keys.jwk();
  }
}
