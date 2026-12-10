import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { AccessTokenClaims } from './domain/tokens';
import { generateRefreshToken, hashRefreshToken, REFRESH_TOKEN_TTL_MS } from './domain/tokens';

export interface IssuedSession {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  /** Emite um novo par access+refresh e persiste o hash do refresh (cadastro e login). */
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
}
