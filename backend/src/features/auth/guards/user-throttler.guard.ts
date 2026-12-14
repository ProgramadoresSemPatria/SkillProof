import { Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { LoginThrottlerGuard } from './login-throttler.guard';

/** Limite por usuário logado (cai no IP sem sessão): quem divide o IP, como numa sala de hackathon, não divide o limite. */
@Injectable()
export class UserThrottlerGuard extends LoginThrottlerGuard {
  protected override async getTracker(req: Request): Promise<string> {
    return req.user?.sub ?? req.ip ?? '';
  }
}
