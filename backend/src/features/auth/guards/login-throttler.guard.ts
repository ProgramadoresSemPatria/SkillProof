import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

// Só a mensagem do 429 (ISSUE-70); o limite em si vem do @Throttle() na rota.
@Injectable()
export class LoginThrottlerGuard extends ThrottlerGuard {
  protected override async getErrorMessage(): Promise<string> {
    return 'Muitas tentativas, tente novamente em instantes';
  }
}
