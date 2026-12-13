import { createHash } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type { AttemptJob, JobsService } from '../../infra/jobs/jobs.service';
import { DEADLINE_DEFENSE_ANSWER_QUEUE, DEADLINE_DEFENSE_START_QUEUE } from '../../infra/jobs/queues';

/** Job de prazo da defesa: só age se `version` ainda é a gravada na sessão (idempotência por versão). */
export interface DefenseDeadlineJobData extends AttemptJob {
  sessionId: string;
  version: number;
}

const logger = new Logger('DefenseDeadlines');

// Id (UUID determinístico) por prazo, versão e tipo, para o pg-boss não duplicar o mesmo agendamento.
function jobId(kind: 'start' | 'answer', sessionId: string, version: number): string {
  const h = createHash('sha256').update(`${kind}:${sessionId}:${version}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

async function schedule(jobs: JobsService, queue: string, kind: 'start' | 'answer', data: DefenseDeadlineJobData, at: Date) {
  try {
    await jobs.send<DefenseDeadlineJobData>(queue, data, { id: jobId(kind, data.sessionId, data.version), startAfter: at });
  } catch (error) {
    // Sem o job, a leitura ainda aplica o vencimento (DEF-02, DEF-06); não derruba a operação já gravada.
    logger.error(`falha ao agendar ${queue}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** DEF-02/DEF-14: vencimento da janela de 24 h para iniciar a defesa. */
export function scheduleDefenseStart(jobs: JobsService, session: { id: string; attemptId: string; deadlineVersion: number; startDeadlineAt: Date }) {
  return schedule(jobs, DEADLINE_DEFENSE_START_QUEUE, 'start', { attemptId: session.attemptId, sessionId: session.id, version: session.deadlineVersion }, session.startDeadlineAt);
}

/** DEF-05/DEF-06: vencimento dos 4 minutos da pergunta aberta. */
export function scheduleDefenseAnswer(jobs: JobsService, session: { id: string; attemptId: string; deadlineVersion: number }, at: Date) {
  return schedule(jobs, DEADLINE_DEFENSE_ANSWER_QUEUE, 'answer', { attemptId: session.attemptId, sessionId: session.id, version: session.deadlineVersion }, at);
}
