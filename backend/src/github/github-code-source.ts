import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { ChallengeCodeSource, RepoFileEntry, RepoRef } from '../review/challenge-code-source';
import { GithubApiError } from './github-error';
import { type GithubTokenOwner, GithubTokenRevokedError, GithubTokenService } from './github-token.service';
import { GithubService } from './github.service';

const TOKEN_TTL_MS = 5 * 60_000;

/** `ChallengeCodeSource` sobre o Octokit (REV-01): lê o código do SHA final com o token do dono do repositório. */
@Injectable()
export class GithubCodeSource implements ChallengeCodeSource {
  // Uma revisão lê dezenas de arquivos do mesmo repositório: o token é resolvido uma vez por repositório.
  // shortcut: cache em memória por réplica, sem invalidar quando o usuário reconecta o GitHub (vence em 5 min), subir quando houver mais de uma réplica ou a troca de token precisar valer na hora.
  private readonly owners = new Map<string, { owner: GithubTokenOwner; expiresAt: number }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly github: GithubService,
    private readonly tokens: GithubTokenService,
  ) {}

  listFiles(ref: RepoRef): Promise<RepoFileEntry[]> {
    return this.withToken(ref, (token) => this.github.listTree(token, ref.owner, ref.name, ref.sha));
  }

  readFile(ref: RepoRef, path: string): Promise<string> {
    return this.withToken(ref, (token) => this.github.readFile(token, ref.owner, ref.name, ref.sha, path));
  }

  /** Um 401 marca o token como recusado e sobe com `alertKind` próprio: o admin vê que é preciso reconectar (CHAL-06). */
  private async withToken<T>(ref: RepoRef, call: (token: string) => Promise<T>): Promise<T> {
    const used = await this.owner(ref);
    try {
      return await this.tokens.run(used, call);
    } catch (error) {
      if (!(error instanceof GithubTokenRevokedError)) throw error;
      // O token em cache pode ser o anterior a uma reconexão: com o token novo do banco, tenta mais uma vez.
      this.owners.delete(`${ref.owner}/${ref.name}`);
      const fresh = await this.owner(ref);
      if (Buffer.from(fresh.tokenEncrypted).equals(Buffer.from(used.tokenEncrypted))) throw error;
      return this.tokens.run(fresh, call);
    }
  }

  private async owner({ owner, name }: RepoRef): Promise<GithubTokenOwner> {
    const key = `${owner}/${name}`;
    const cached = this.owners.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.owner;

    const run = await this.prisma.challengeRun.findFirst({
      where: { repoOwner: owner, repoName: name },
      select: { attempt: { select: { user: { select: { github: { select: { userId: true, tokenEncrypted: true } } } } } } },
    });
    const account = run?.attempt.user.github;
    if (!account) throw new GithubApiError(`sem token do GitHub para ${owner}/${name}`, 'UNAUTHORIZED', null, false);
    this.owners.set(key, { owner: account, expiresAt: Date.now() + TOKEN_TTL_MS });
    return account;
  }
}
