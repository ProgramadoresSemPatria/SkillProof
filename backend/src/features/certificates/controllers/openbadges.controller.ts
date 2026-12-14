import { Controller, Get, Header, Param } from '@nestjs/common';
import { DomainError } from '../../../common/errors/domain-error';
import { ApiContract } from '../../../common/openapi-contract';
import { OpenBadgesService } from '../services/openbadges.service';

/**
 * Open Badges 3.0, sem login (P3-03, P3-04, P3-07): o emissor e os achievements que a credencial cita, e a chave
 * pública do VC-JWT numa URL fixa, fora do /v1 (ver `create-app.ts`).
 */
@Controller()
export class OpenBadgesController {
  constructor(private readonly openBadges: OpenBadgesService) {}

  @Get('openbadges/issuer')
  @ApiContract('/v1/openbadges/issuer', 'get')
  issuer() {
    return this.openBadges.profile();
  }

  @Get('openbadges/achievements/:track')
  @ApiContract('/v1/openbadges/achievements/{track}', 'get')
  achievement(@Param('track') track: string) {
    const achievement = this.openBadges.achievement(track);
    if (!achievement) throw new DomainError(404, 'NOT_FOUND', 'Trilha não encontrada');
    return achievement;
  }

  @Get('.well-known/skillproof-openbadges-key')
  @Header('Content-Type', 'application/jwk+json')
  @Header('Cache-Control', 'public, max-age=3600')
  @ApiContract('/.well-known/skillproof-openbadges-key', 'get')
  key() {
    return this.openBadges.jwk();
  }
}
