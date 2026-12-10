import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { DomainError } from '../common/domain-error';
import type { AccessTokenClaims } from './domain/tokens';

declare module 'express' {
  interface Request {
    user?: AccessTokenClaims;
  }
}

/** AUTH-07: exige um `access_token` válido no cookie; 401 se ausente/expirado/inválido. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const token = req.cookies?.access_token as string | undefined;
    if (!token) {
      throw new DomainError(401, 'UNAUTHENTICATED', 'Sessão inválida');
    }

    try {
      req.user = await this.jwt.verifyAsync<AccessTokenClaims>(token);
    } catch {
      throw new DomainError(401, 'UNAUTHENTICATED', 'Sessão inválida');
    }
    return true;
  }
}

/** ADM-05: exige `role=ADMIN` no access token já verificado por `JwtAuthGuard`. */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (req.user?.role !== 'ADMIN') {
      throw new DomainError(403, 'FORBIDDEN', 'Acesso restrito a administradores');
    }
    return true;
  }
}
