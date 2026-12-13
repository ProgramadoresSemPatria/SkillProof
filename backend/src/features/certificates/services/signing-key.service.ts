import { Inject, Injectable } from '@nestjs/common';
import type { KeyObject } from 'node:crypto';
import type { AppConfig } from '../../../infra/config/config';
import { APP_CONFIG } from '../../../infra/config/config.module';
import { derivePublicKey, publicJwk } from '../domain/signing-key';

/** Par de chaves Ed25519 dos certificados: a privada assina (T54), a pública confere (T56) e é publicada (CERT-03). */
@Injectable()
export class SigningKeyService {
  readonly privateKey: KeyObject;
  readonly publicKey: KeyObject;
  readonly keyId: string;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.privateKey = config.certSigning.privateKey;
    this.publicKey = derivePublicKey(this.privateKey);
    this.keyId = config.certSigning.keyId;
  }

  jwk() {
    return publicJwk(this.publicKey, this.keyId);
  }
}
