import { Inject, Injectable } from '@nestjs/common';
import { createPublicKey, type KeyObject } from 'node:crypto';
import type { AppConfig } from '../../../infra/config/config';
import { APP_CONFIG } from '../../../infra/config/config.module';
import { buildAchievement, buildProfile, type OpenBadgeUrls, trackFromSlug } from '../domain/openbadge';
import { openBadgesPublicJwk } from '../domain/openbadges-key';

/**
 * Open Badges 3.0 (P3-03, P3-04, P3-07, AD-016): o emissor, os achievements e a chave RSA própria, separada da chave
 * Ed25519 do certificado. As URLs saem de `PUBLIC_API_URL` e `FRONTEND_ORIGIN`.
 */
@Injectable()
export class OpenBadgesService {
  readonly urls: OpenBadgeUrls;
  readonly privateKey: KeyObject;
  readonly publicKey: KeyObject;
  readonly keyId: string;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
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
}
