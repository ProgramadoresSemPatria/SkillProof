import { Inject, Injectable } from '@nestjs/common';
import { APP_CONFIG } from '../config/config.module';
import type { AppConfig } from '../config/config';
import { PrismaService } from '../prisma/prisma.service';
import { GithubApiError } from './github-error';
import { decryptToken } from './token-crypto';

/** Conta do GitHub do candidato, como os jobs a carregam do banco. */
export interface GithubTokenOwner {
  userId: string;
  tokenEncrypted: Uint8Array;
}

/**
 * 401 do GitHub com o token salvo do candidato (autorização revogada, token descartado). Não muda sozinho:
 * repetir o job não adianta, só o candidato reconectando o GitHub resolve (CHAL-06). `alertKind` é o tipo
 * do AdminAlert quando um job o deixa subir até o `JobsService`.
 */
export class GithubTokenRevokedError extends GithubApiError {
  readonly alertKind = 'GITHUB_TOKEN_REVOKED';

  constructor(message: string, status: number | null) {
    super(message, 'UNAUTHORIZED', status, false);
    this.name = 'GithubTokenRevokedError';
  }
}

/** Chamadas ao GitHub com o token do candidato: um 401 marca o token como recusado para a tela pedir a reconexão. */
@Injectable()
export class GithubTokenService {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly prisma: PrismaService,
  ) {}

  /** Roda `call` com o token decifrado; num 401, marca o token e lança `GithubTokenRevokedError`. */
  async run<T>(owner: GithubTokenOwner, call: (token: string) => Promise<T>): Promise<T> {
    try {
      return await call(decryptToken(owner.tokenEncrypted, this.config.github.tokenKey));
    } catch (error) {
      if (!(error instanceof GithubApiError) || error.kind !== 'UNAUTHORIZED' || error instanceof GithubTokenRevokedError) throw error;
      await this.markRevoked(owner);
      throw new GithubTokenRevokedError(error.message, error.status);
    }
  }

  /**
   * Só marca o token que falhou: se o candidato reconectou enquanto o job rodava com o token velho,
   * o token novo continua valendo.
   */
  async markRevoked({ userId, tokenEncrypted }: GithubTokenOwner, now = new Date()): Promise<void> {
    await this.prisma.githubAccount.updateMany({ where: { userId, tokenEncrypted: Buffer.from(tokenEncrypted), tokenRevokedAt: null }, data: { tokenRevokedAt: now } });
  }
}
