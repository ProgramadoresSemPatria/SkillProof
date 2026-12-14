import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma, type User } from '@prisma/client';
import { DomainError } from '../../../common/errors/domain-error';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { isLoginLocked, LOCK_DURATION_MS, MAX_FAILED_LOGINS } from '../domain/login-lockout';
import type { AccessTokenClaims } from '../domain/tokens';
import { generateRefreshToken, hashRefreshToken, REFRESH_TOKEN_TTL_MS } from '../domain/tokens';
import { HashingService } from './hashing.service';

export interface IssuedSession {
  accessToken: string;
  refreshToken: string;
}

// Hash Argon2id fixo (sem senha real correspondente), verificado quando o
// e-mail não existe para que login com conta inexistente gaste o mesmo tempo
// de hashing que uma senha errada em conta existente — evita vazar por timing
// se um e-mail está cadastrado (AUTH-05/ISSUE-65).
const DUMMY_PASSWORD_HASH =
  '$argon2id$v=19$m=65536,t=3,p=4$9V5TbIj5yhN3l5166BuNig$khWhprGqKpkG5PSwA1SCzBhNYZuMaUMRMC5cDHUfT+c';

@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly hashing: HashingService,
  ) {}

  /**
   * Emite um novo par access+refresh e persiste o hash do refresh (cadastro e
   * login). Aceita um client de transação opcional para o cadastro gravar
   * usuário e refresh atomicamente (ver signup.service.ts).
   */
  async issueSession(
    userId: string,
    role: AccessTokenClaims['role'],
    db: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<IssuedSession> {
    const accessToken = await this.jwt.signAsync({ sub: userId, role } satisfies AccessTokenClaims);
    const refreshToken = generateRefreshToken();
    await db.refreshToken.create({
      data: {
        userId,
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      },
    });
    return { accessToken, refreshToken };
  }

  /** AUTH-05/AUTH-06: valida credenciais, bloqueia após 5 erros consecutivos por 15 min. */
  async login(email: string, password: string): Promise<{ user: User } & IssuedSession> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      await this.hashing.verify(DUMMY_PASSWORD_HASH, password);
      throw new DomainError(401, 'INVALID_CREDENTIALS', 'Credenciais inválidas');
    }

    const now = new Date();
    if (isLoginLocked(user, now)) {
      throw new DomainError(423, 'LOGIN_LOCKED', 'Login bloqueado', { lockedUntil: user.loginLockedUntil!.toISOString() });
    }

    const valid = await this.hashing.verify(user.passwordHash, password);
    if (!valid) {
      // Incremento atômico numa única instrução SQL: a condição e o valor do
      // bloqueio usam o estado corrente do banco, não uma leitura prévia em
      // memória — necessário para duas tentativas erradas em paralelo não se
      // sobrescreverem (a 5ª é sempre a 5ª, mesmo sob corrida) e para não
      // reestender a janela de bloqueio já ativa a cada novo erro.
      const lockUntilIfTriggered = new Date(now.getTime() + LOCK_DURATION_MS);
      const rows = await this.prisma.$queryRaw<{ loginLockedUntil: Date | null }[]>(Prisma.sql`
        UPDATE "User"
        SET "failedLogins" = "failedLogins" + 1,
            "loginLockedUntil" = CASE
              WHEN "failedLogins" + 1 >= ${MAX_FAILED_LOGINS} AND ("loginLockedUntil" IS NULL OR "loginLockedUntil" <= ${now})
              THEN ${lockUntilIfTriggered}
              ELSE "loginLockedUntil"
            END
        WHERE id = ${user.id}
        RETURNING "loginLockedUntil"
      `);
      const loginLockedUntil = rows[0]!.loginLockedUntil;

      if (loginLockedUntil && loginLockedUntil.getTime() > now.getTime()) {
        throw new DomainError(423, 'LOGIN_LOCKED', 'Login bloqueado', { lockedUntil: loginLockedUntil.toISOString() });
      }
      throw new DomainError(401, 'INVALID_CREDENTIALS', 'Credenciais inválidas');
    }

    // Reseta e emite sessão só se a conta seguir destrancada neste exato
    // instante: uma 5ª falha concorrente pode travar a conta entre a
    // verificação da senha (acima) e esta escrita; a condição evita que uma
    // senha correta desfaça um bloqueio que acabou de ser gravado por outra
    // requisição.
    const unlocked = await this.prisma.user.updateMany({
      where: { id: user.id, OR: [{ loginLockedUntil: null }, { loginLockedUntil: { lte: now } }] },
      data: { failedLogins: 0, loginLockedUntil: null },
    });
    if (unlocked.count === 0) {
      const locked = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
      throw new DomainError(423, 'LOGIN_LOCKED', 'Login bloqueado', { lockedUntil: locked.loginLockedUntil!.toISOString() });
    }

    const tokens = await this.issueSession(user.id, user.role);
    return { user, ...tokens };
  }

  /** AUTH-07: rotação atômica — consome o refresh só se válido, cria o sucessor só se exatamente uma linha mudou. */
  async refresh(refreshToken: string): Promise<IssuedSession> {
    const tokenHash = hashRefreshToken(refreshToken);
    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.refreshToken.findUnique({ where: { tokenHash } });
      if (!existing) {
        throw new DomainError(401, 'UNAUTHENTICATED', 'Sessão inválida');
      }

      const consumed = await tx.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null, expiresAt: { gt: now } },
        data: { revokedAt: now },
      });
      if (consumed.count !== 1) {
        throw new DomainError(401, 'UNAUTHENTICATED', 'Sessão inválida');
      }

      const user = await tx.user.findUniqueOrThrow({ where: { id: existing.userId } });
      const accessToken = await this.jwt.signAsync({ sub: user.id, role: user.role } satisfies AccessTokenClaims);
      const newRefreshToken = generateRefreshToken();
      await tx.refreshToken.create({
        data: {
          userId: user.id,
          tokenHash: hashRefreshToken(newRefreshToken),
          expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_MS),
        },
      });
      return { accessToken, refreshToken: newRefreshToken };
    });
  }

  /** Revoga o refresh token corrente (logout); idempotente se já revogado/ausente. */
  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) return;
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: hashRefreshToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
