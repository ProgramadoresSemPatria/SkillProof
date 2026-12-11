import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DomainError } from '../common/domain-error';
import { PrismaService } from '../prisma/prisma.service';
import type { SignupPayload } from './domain/signup-validation';
import { HashingService } from './hashing.service';
import { SessionService } from './session.service';

@Injectable()
export class SignupService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hashing: HashingService,
    private readonly session: SessionService,
  ) {}

  async signup(payload: SignupPayload) {
    const passwordHash = await this.hashing.hash(payload.password);

    try {
      // Mesma transação para usuário e refresh (AUTH-01): se a sessão falhar,
      // o usuário não fica persistido sem sessão — senão um novo cadastro
      // responderia EMAIL_TAKEN para uma conta que nunca recebeu acesso.
      return await this.prisma.$transaction(async (tx) => {
        // O UNIQUE do Postgres em `email` decide a corrida (AUTH-02); sem checagem prévia.
        const user = await tx.user.create({
          data: { name: payload.name, email: payload.email, passwordHash },
        });
        const tokens = await this.session.issueSession(user.id, user.role, tx);
        return { user, ...tokens };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002' &&
        (error.meta?.target as string[] | undefined)?.includes('email')
      ) {
        throw new DomainError(409, 'EMAIL_TAKEN', 'E-mail já cadastrado');
      }
      throw error;
    }
  }
}
