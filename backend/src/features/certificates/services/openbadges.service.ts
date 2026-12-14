import { Inject, Injectable } from '@nestjs/common';
import { createPublicKey, type KeyObject, randomBytes } from 'node:crypto';
import { DomainError } from '../../../common/errors/domain-error';
import type { AppConfig } from '../../../infra/config/config';
import { APP_CONFIG } from '../../../infra/config/config.module';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { buildAchievement, buildCredential, buildProfile, type OpenBadgeUrls, trackFromSlug } from '../domain/openbadge';
import { openBadgesPublicJwk } from '../domain/openbadges-key';
import { resolveCertificate } from '../domain/status';
import { signCredential } from '../domain/vc-jwt';
import { SigningKeyService } from './signing-key.service';

/** Bytes do salt do hash do e-mail: um novo a cada export, para dois exports não terem o mesmo `identityHash`. */
const SALT_BYTES = 16;

/**
 * Open Badges 3.0 (P3-02..07, AD-017): o emissor, os achievements, a chave RSA própria (separada da chave Ed25519 do
 * certificado) e o export do certificado do usuário. As URLs saem de `PUBLIC_API_URL` e `FRONTEND_ORIGIN`.
 */
@Injectable()
export class OpenBadgesService {
  readonly urls: OpenBadgeUrls;
  readonly privateKey: KeyObject;
  readonly publicKey: KeyObject;
  readonly keyId: string;

  constructor(
    @Inject(APP_CONFIG) config: AppConfig,
    private readonly prisma: PrismaService,
    private readonly certificateKeys: SigningKeyService,
  ) {
    this.urls = { publicApiUrl: config.challenge.publicApiUrl, webUrl: config.frontendOrigin };
    this.privateKey = config.openBadgesSigning.privateKey;
    this.publicKey = createPublicKey(this.privateKey);
    this.keyId = config.openBadgesSigning.keyId;
  }

  profile() {
    return buildProfile(this.urls);
  }

  /** `null` para uma trilha que não existe. */
  achievement(slug: string) {
    const track = trackFromSlug(slug);
    return track ? buildAchievement(this.urls, track) : null;
  }

  jwk() {
    return openBadgesPublicJwk(this.publicKey, this.keyId);
  }

  /**
   * Certificado mais recente do usuário como credencial assinada, montada na hora e sem gravar nada. Só um certificado
   * `VALID` sai (P3-05): a credencial não tem lista de revogação e seria aceita fora da plataforma (AD-013).
   */
  async exportFor(userId: string, now = new Date()) {
    // A mesma escolha de "meu certificado": vale o emitido por último.
    const cert = await this.prisma.certificate.findFirst({
      where: { attempt: { userId } },
      orderBy: { issuedAt: 'desc' },
      include: { attempt: { select: { user: { select: { email: true } } } } },
    });
    if (!cert) throw new DomainError(404, 'CERTIFICATE_NOT_FOUND', 'Certificado não encontrado');

    // O conteúdo vem do payload assinado, nunca das colunas; a regra do status é a da verificação pública.
    const { signed, status } = resolveCertificate(cert, this.certificateKeys, now);
    if (!signed || status !== 'VALID') {
      throw new DomainError(409, 'CERTIFICATE_NOT_EXPORTABLE', 'Certificado não pode ser exportado', { status });
    }

    const credential = buildCredential({
      payload: signed,
      email: cert.attempt.user.email,
      salt: randomBytes(SALT_BYTES).toString('hex'),
      urls: this.urls,
    });
    return { jwt: await signCredential(credential, this.privateKey, this.urls), credential };
  }
}
