import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { APP_CONFIG } from '../../../infra/config/config.module';
import type { AppConfig } from '../../../infra/config/config';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { encryptToken } from '../token-crypto';

export const GITHUB_SCOPES = ['public_repo', 'admin:repo_hook'];
const GITHUB_TIMEOUT_MS = 10_000;

export type LinkResult = 'connected' | 'GITHUB_OAUTH_FAILED' | 'GITHUB_IN_USE';

@Injectable()
export class GithubOAuthService {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly prisma: PrismaService,
  ) {}

  authorizeUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.config.github.clientId,
      redirect_uri: this.config.github.callbackUrl,
      scope: GITHUB_SCOPES.join(' '),
      state,
    });
    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }

  /** GH-02..04: troca o code, lê o usuário do GitHub e vincula; nada é gravado em caso de falha. */
  async link(userId: string, code: string): Promise<LinkResult> {
    const githubUser = await this.fetchGithubUser(code);
    if (!githubUser) {
      return 'GITHUB_OAUTH_FAILED';
    }

    const githubId = BigInt(githubUser.id);
    const owner = await this.prisma.githubAccount.findUnique({ where: { githubId } });
    if (owner && owner.userId !== userId) {
      return 'GITHUB_IN_USE';
    }

    const data = { githubId, login: githubUser.login, tokenEncrypted: encryptToken(githubUser.token, this.config.github.tokenKey) };
    try {
      await this.prisma.githubAccount.upsert({ where: { userId }, create: { userId, ...data }, update: data });
    } catch (error) {
      // Corrida: outro usuário vinculou o mesmo githubId entre a leitura e a escrita.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return 'GITHUB_IN_USE';
      }
      throw error;
    }
    return 'connected';
  }

  /** Revoga o token na conta do candidato. 404 e 422 dizem que ele já não vale (revogado por ele): conta como feito. */
  async revokeToken(token: string): Promise<void> {
    const { clientId, clientSecret } = this.config.github;
    const res = await fetch(`https://api.github.com/applications/${clientId}/token`, {
      method: 'DELETE',
      headers: { Accept: 'application/vnd.github+json', Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`, 'User-Agent': 'SkillProof' },
      body: JSON.stringify({ access_token: token }),
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
    });
    if (!res.ok && res.status !== 404 && res.status !== 422) throw new Error(`GitHub recusou revogar o token: ${res.status}`);
  }

  private async fetchGithubUser(code: string): Promise<{ id: number; login: string; token: string } | null> {
    try {
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: this.config.github.clientId,
          client_secret: this.config.github.clientSecret,
          code,
          redirect_uri: this.config.github.callbackUrl,
        }),
        signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      });
      const tokenBody = (await tokenRes.json()) as { access_token?: string; scope?: string };
      const granted = (tokenBody.scope ?? '').split(/[,\s]+/);
      if (!tokenRes.ok || !tokenBody.access_token || !GITHUB_SCOPES.every((s) => granted.includes(s))) {
        return null;
      }

      const userRes = await fetch('https://api.github.com/user', {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${tokenBody.access_token}`,
          'User-Agent': 'SkillProof',
        },
        signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      });
      const user = (await userRes.json()) as { id?: number; login?: string };
      if (!userRes.ok || typeof user.id !== 'number' || typeof user.login !== 'string') {
        return null;
      }
      return { id: user.id, login: user.login, token: tokenBody.access_token };
    } catch {
      return null;
    }
  }
}
