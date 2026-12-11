import { Injectable } from '@nestjs/common';
import { Prisma, type SignalKind, type Stage } from '@prisma/client';
import { currentAttempt } from '../attempts/user-state';
import { DomainError } from '../common/domain-error';
import { PrismaService } from '../prisma/prisma.service';

// Só estes quatro vêm do web; QUICK_ANSWER_AFTER_RETURN e CONCENTRATED_COMMIT são gerados pela API.
const CLIENT_KINDS: readonly SignalKind[] = ['TAB_SWITCH', 'WINDOW_BLUR', 'PASTE_ATTEMPT', 'COPY_ATTEMPT'];
const CLIENT_STAGES: readonly Stage[] = ['THEORY', 'DEFENSE'];

const isDate = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const isIndex = (v: unknown) => v === undefined || (Number.isInteger(v) && (v as number) >= 1);

/** Sinais de integridade (INT-01, INT-05, DEF-07): só registram, nunca mudam nota (INT-03). */
@Injectable()
export class IntegrityService {
  constructor(private readonly prisma: PrismaService) {}

  async record(userId: string, body: unknown): Promise<void> {
    const b = (body ?? {}) as Record<string, unknown>;
    const ref = (b.ref ?? {}) as Record<string, unknown>;
    const fields: { field: string; code: string }[] = [];
    if (!CLIENT_KINDS.includes(b.kind as SignalKind)) fields.push({ field: 'kind', code: 'INVALID_KIND' });
    if (!CLIENT_STAGES.includes(b.stage as Stage)) fields.push({ field: 'stage', code: 'INVALID_STAGE' });
    if (!isDate(b.at)) fields.push({ field: 'at', code: 'INVALID_DATE' });
    for (const f of ['leftAt', 'returnedAt'] as const) if (b[f] !== undefined && !isDate(b[f])) fields.push({ field: f, code: 'INVALID_DATE' });
    if (typeof ref !== 'object' || !isIndex(ref.questionIndex) || !isIndex(ref.turnIndex)) fields.push({ field: 'ref', code: 'INVALID_REF' });
    if (fields.length) throw new DomainError(400, 'VALIDATION_FAILED', 'Dados inválidos', { fields });

    const attempt = await currentAttempt(this.prisma, userId);
    if (!attempt) throw new DomainError(404, 'NO_ACTIVE_ATTEMPT', 'Nenhuma tentativa');

    const detail: Record<string, unknown> = { clientAt: b.at };
    if (b.kind === 'TAB_SWITCH') {
      if (b.leftAt !== undefined) detail.leftAt = b.leftAt;
      if (b.returnedAt !== undefined) detail.returnedAt = b.returnedAt;
    }
    if (ref.questionIndex !== undefined) detail.questionIndex = ref.questionIndex;
    if (ref.turnIndex !== undefined) detail.turnIndex = ref.turnIndex;

    // O horário gravado é o do servidor (`occurredAt` tem default now()); o do navegador é informativo.
    await this.write(this.prisma, attempt.id, b.kind as SignalKind, b.stage as Stage, detail);
  }

  /** O sinal e `hasIntegritySignals` (filtro ADM-01) mudam na mesma transação. */
  private async write(db: PrismaService, attemptId: string, kind: SignalKind, stage: Stage, detail: Record<string, unknown>) {
    await db.$transaction([
      db.integritySignal.create({ data: { attemptId, kind, stage, detail: detail as Prisma.InputJsonValue } }),
      db.attempt.update({ where: { id: attemptId }, data: { hasIntegritySignals: true } }),
    ]);
  }
}
