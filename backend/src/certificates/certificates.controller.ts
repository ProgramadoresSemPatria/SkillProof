import { Controller, Get, Header, Inject, Param, Req, StreamableFile, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards';
import { DomainError } from '../common/domain-error';
import { ApiContract } from '../common/openapi-contract';
import type { AppConfig } from '../config/config';
import { APP_CONFIG } from '../config/config.module';
import { PrismaService } from '../prisma/prisma.service';
import type { Locale } from '../review/domain/review';
import { verifyUrl } from './domain/payload';
import { signedPayloadOf } from './domain/signed-payload';
import { CODE_PATTERN } from './domain/signing';
import { certificateStatus } from './domain/status';
import { MyCertificateService } from './my-certificate.service';
import { PdfService } from './pdf.service';
import { SigningKeyService } from './signing-key.service';

const locale = (req: Request): Locale => (req.headers['accept-language']?.toLowerCase().startsWith('pt') ? 'pt' : 'en');

@Controller('certificates')
@UseGuards(JwtAuthGuard)
export class CertificatesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pdf: PdfService,
    private readonly mine: MyCertificateService,
    private readonly keys: SigningKeyService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** CERT-01/CERT-04: o certificado do usuário logado; sem certificado, 404 `CERTIFICATE_NOT_FOUND`. */
  @Get('mine')
  @Header('Cache-Control', 'private, no-store')
  @ApiContract('/v1/certificates/mine', 'get')
  myCertificate(@Req() req: Request) {
    return this.mine.mine(req.user!.sub);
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
    if (certificate.attempt.userId !== req.user!.sub && req.user!.role !== 'ADMIN') throw new DomainError(403, 'FORBIDDEN', 'Acesso restrito ao dono do certificado');

    // Mesma regra da verificação pública: o PDF sai do payload assinado, nunca das colunas nem de um payload adulterado.
    const signed = signedPayloadOf(certificate, this.keys);
    if (!signed) throw new Error(`Assinatura do certificado ${code} não confere`);
    const status = certificateStatus({ expiresAt: new Date(signed.expiresAt), revokedAt: certificate.revokedAt }, true, new Date());
    if (status === 'INVALID_SIGNATURE') throw new Error('Status inesperado');

    const pdf = await this.pdf.render(signed, locale(req), verifyUrl(this.config.frontendOrigin, code), status);
    return new StreamableFile(pdf, { type: 'application/pdf', disposition: `attachment; filename="skillproof-${code}.pdf"` });
  }
}
