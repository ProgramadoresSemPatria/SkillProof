import { Controller, Get, Header, Inject, Param, Req, StreamableFile, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { localeOf } from '../../../common/domain/locale';
import { JwtAuthGuard, isAdminNow } from '../../auth/guards/guards';
import { DomainError } from '../../../common/errors/domain-error';
import { ApiContract } from '../../../common/openapi-contract';
import type { AppConfig } from '../../../infra/config/config';
import { APP_CONFIG } from '../../../infra/config/config.module';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { verifyUrl } from '../domain/payload';
import { CODE_PATTERN } from '../domain/signing';
import { resolveCertificate } from '../domain/status';
import { MyCertificateService } from '../services/my-certificate.service';
import { OpenBadgesService } from '../services/openbadges.service';
import { PdfService } from '../services/pdf.service';
import { SigningKeyService } from '../services/signing-key.service';

@Controller('certificates')
@UseGuards(JwtAuthGuard)
export class CertificatesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pdf: PdfService,
    private readonly mine: MyCertificateService,
    private readonly keys: SigningKeyService,
    private readonly openBadges: OpenBadgesService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** CERT-01/CERT-04: o certificado do usuário logado; sem certificado, 404 `CERTIFICATE_NOT_FOUND`. */
  @Get('mine')
  @Header('Cache-Control', 'private, no-store')
  @ApiContract('/v1/certificates/mine', 'get')
  myCertificate(@Req() req: Request) {
    return this.mine.mine(req.user!.sub);
  }

  /** P3-02/P3-05/P3-06: o certificado do usuário logado como Open Badges 3.0 assinado; fora de `VALID`, 409. */
  @Get('mine/openbadge')
  @Header('Cache-Control', 'private, no-store')
  @ApiContract('/v1/certificates/mine/openbadge', 'get')
  exportOpenBadge(@Req() req: Request) {
    return this.openBadges.exportFor(req.user!.sub);
  }

  /** CERT-04: só o dono do certificado ou um admin baixa o PDF. */
  @Get(':code/pdf')
  @Header('Cache-Control', 'private, no-store')
  @ApiContract('/v1/certificates/{code}/pdf', 'get')
  async download(@Param('code') code: string, @Req() req: Request) {
    const certificate = CODE_PATTERN.test(code)
      ? await this.prisma.certificate.findUnique({ where: { code }, include: { attempt: { select: { userId: true } } } })
      : null;
    if (!certificate) throw new DomainError(404, 'CERTIFICATE_NOT_FOUND', 'Certificado não encontrado');
    // Admin pela role de agora (banco), não pela do JWT, que sobrevive ao rebaixamento por até 15 min.
    if (certificate.attempt.userId !== req.user!.sub && !(await isAdminNow(this.prisma, req.user!.sub))) throw new DomainError(403, 'FORBIDDEN', 'Acesso restrito ao dono do certificado');

    // Mesma regra da verificação pública: o PDF sai do payload assinado, nunca das colunas nem de um payload adulterado.
    const { signed, status } = resolveCertificate(certificate, this.keys, new Date());
    if (!signed || status === 'INVALID_SIGNATURE') throw new Error(`Assinatura do certificado ${code} não confere`);

    const pdf = await this.pdf.render(signed, localeOf(req), verifyUrl(this.config.frontendOrigin, code), status);
    return new StreamableFile(pdf, { type: 'application/pdf', disposition: `attachment; filename="skillproof-${code}.pdf"` });
  }
}
