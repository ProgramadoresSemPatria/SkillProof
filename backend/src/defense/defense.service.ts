import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Attempt, DefenseSession } from '@prisma/client';
import { Prisma } from '@prisma/client';
import { AI_CLIENT } from '../ai-client/ai-client.module';
import { unwrapAi } from '../ai-client/call';
import type { AiClient, AiSchemas } from '../ai-client/client';
import { LlmBudgetService } from '../ai-client/llm-budget.service';
import { transition } from '../attempts/domain/attempt-state';
import { MAX_STAGE_TRIES } from '../attempts/domain/stage-tries';
import { currentAttempt } from '../attempts/user-state';
import { DomainError } from '../common/domain-error';
import type { AppConfig } from '../config/config';
import { APP_CONFIG } from '../config/config.module';
import { timing } from '../config/domain/timing';
import { type AttemptJob, JobsService } from '../jobs/jobs.service';
import { DEFENSE_QUESTION_QUEUE } from '../jobs/queues';
import { PrismaService } from '../prisma/prisma.service';
import { CodeFilesService } from '../review/code-files.service';
import type { Locale } from '../review/domain/review';
import {
  DEFENSE_RUBRIC,
  type StoredTurn,
  allTurnsClosed,
  closedTurns,
  defenseStatus,
  isClosed,
  openTurn,
  outcomeOf,
  sessionLocale,
  usedTries,
} from './domain/defense';

export interface QuestionJobData extends AttemptJob {
  sessionId: string;
  /** Posição (0-based) da pergunta a gerar: quantas perguntas a sessão já tem. */
  index: number;
  locale?: Locale;
}

const json = (value: unknown) => value as Prisma.InputJsonValue;
const turnsOf = (session: DefenseSession) => session.turns as unknown as StoredTurn[];

function unavailable(attempt: Attempt): DomainError {
  if (attempt.status === 'PAUSED') return new DomainError(409, 'ATTEMPT_PAUSED', 'Tentativa pausada');
  return new DomainError(409, 'INVALID_TRANSITION', 'Ação inválida para o estado atual', { status: attempt.status });
}

/** Defesa técnica (DEF-01..14): uma pergunta por vez, gerada pela IA em job, com prazo no servidor. */
@Injectable()
export class DefenseService {
  private readonly logger = new Logger(DefenseService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jobs: JobsService,
    private readonly budget: LlmBudgetService,
    private readonly code: CodeFilesService,
    @Inject(AI_CLIENT) private readonly ai: AiClient,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  private get timing() {
    return timing(this.config.demoMode);
  }

  private async attemptOf(userId: string): Promise<Attempt> {
    const attempt = await currentAttempt(this.prisma, userId);
    if (!attempt) throw new DomainError(404, 'NO_ACTIVE_ATTEMPT', 'Nenhuma tentativa');
    return attempt;
  }

  private lastSession(attemptId: string) {
    return this.prisma.defenseSession.findFirst({ where: { attemptId }, orderBy: { tryNumber: 'desc' } });
  }

  async state(userId: string, locale: Locale) {
    const attempt = await this.attemptOf(userId);
    const session = await this.lastSession(attempt.id);
    if (!session) throw new DomainError(409, 'STAGE_NOT_AVAILABLE', 'Etapa ainda não liberada', { status: attempt.status });
    return this.view(attempt, session, locale, new Date());
  }

  /** Inicia a defesa, ou a refação na 2ª janela (DEF-03, DEF-12, DEF-14); idempotente se já começou. */
  async start(userId: string, locale: Locale) {
    const attempt = await this.attemptOf(userId);
    if (attempt.status !== 'DEFENSE') throw unavailable(attempt);
    const session = await this.lastSession(attempt.id);
    if (!session || session.finishedAt) throw unavailable(attempt);
    const now = new Date();
    if (session.startedAt) return this.view(attempt, session, locale, now);

    const started = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.defenseSession.updateMany({
        where: { id: session.id, startedAt: null, finishedAt: null, deadlineVersion: session.deadlineVersion },
        data: { startedAt: now, deadlineVersion: { increment: 1 } },
      });
      if (updated.count !== 1) return false;
      await tx.attempt.update({ where: { id: attempt.id }, data: { defenseTries: session.tryNumber } });
      return true;
    });
    if (started) await this.enqueueQuestion(attempt.id, session.id, 0, locale);
    return this.view(attempt, (await this.lastSession(attempt.id))!, locale, now);
  }

  /** Registra a resposta da pergunta atual e pede a próxima à IA (DEF-03, DEF-05). */
  async answer(userId: string, body: unknown, locale: Locale) {
    const { turnIndex, text } = (body ?? {}) as { turnIndex?: unknown; text?: unknown };
    const fields: { field: string; code: string }[] = [];
    if (!Number.isInteger(turnIndex) || (turnIndex as number) < 1) fields.push({ field: 'turnIndex', code: 'INVALID_INDEX' });
    if (typeof text !== 'string' || text.trim() === '') fields.push({ field: 'text', code: 'REQUIRED' });
    else if (text.length > 20_000) fields.push({ field: 'text', code: 'TOO_LONG' });
    if (fields.length) throw new DomainError(400, 'VALIDATION_FAILED', 'Dados inválidos', { fields });

    const attempt = await this.attemptOf(userId);
    if (attempt.status !== 'DEFENSE') throw unavailable(attempt);
    const session = await this.lastSession(attempt.id);
    if (!session?.startedAt || session.finishedAt) throw unavailable(attempt);
    const now = new Date();

    const open = openTurn(turnsOf(session));
    const mismatch = () =>
      new DomainError(409, 'TURN_INDEX_MISMATCH', 'Esta pergunta não está mais disponível', { currentIndex: closedTurns(turnsOf(session)).length + 1 });
    if (!open || open.index !== turnIndex) throw mismatch();

    if (!(await this.closeTurn(session, { answer: text as string, answeredAt: now.toISOString(), expired: false }))) throw mismatch();
    return this.view(await this.prisma.attempt.findUniqueOrThrow({ where: { id: attempt.id } }), (await this.lastSession(attempt.id))!, locale, now);
  }

  /**
   * Fecha a pergunta aberta (respondida ou vencida) e segue: próxima pergunta, ou a avaliação depois da última.
   * `deadlineVersion` muda a cada avanço; quem leu uma versão antiga não grava nada (devolve false).
   */
  private async closeTurn(session: DefenseSession, change: Pick<StoredTurn, 'answer' | 'answeredAt' | 'expired'>): Promise<boolean> {
    const turns = turnsOf(session).map((turn) => (isClosed(turn) ? turn : { ...turn, ...change }));
    const closed = closedTurns(turns).length;
    const done = closed >= session.totalQuestions;
    const ok = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.defenseSession.updateMany({
        where: { id: session.id, deadlineVersion: session.deadlineVersion, finishedAt: null },
        data: { turns: json(turns), currentIndex: closed, answerDeadlineAt: null, deadlineVersion: { increment: 1 } },
      });
      if (updated.count !== 1) return false;
      if (done) {
        const next = transition({ status: 'DEFENSE' }, 'DEFENSE_ANSWERED');
        if (next.ok) await tx.attempt.updateMany({ where: { id: session.attemptId, status: 'DEFENSE' }, data: { status: next.state.status } });
      }
      return true;
    });
    if (ok && !done) await this.enqueueQuestion(session.attemptId, session.id, turns.length, sessionLocale(turns));
    return ok;
  }

  private async enqueueQuestion(attemptId: string, sessionId: string, index: number, locale: Locale) {
    try {
      await this.jobs.send<QuestionJobData>(DEFENSE_QUESTION_QUEUE, { attemptId, sessionId, index, locale });
    } catch (error) {
      this.logger.error(`falha ao enfileirar ${DEFENSE_QUESTION_QUEUE}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /** Job `defense.question` (DEF-04): idempotente; só gera se a sessão ainda espera exatamente esta pergunta. */
  async generateQuestion({ attemptId, sessionId, index, locale }: QuestionJobData): Promise<void> {
    const attempt = await this.prisma.attempt.findUnique({ where: { id: attemptId } });
    const session = await this.prisma.defenseSession.findUnique({ where: { id: sessionId } });
    if (attempt?.status !== 'DEFENSE' || !session?.startedAt || session.finishedAt) return;
    const turns = turnsOf(session);
    if (turns.length !== index || allTurnsClosed(turns, session.totalQuestions)) return;

    const run = await this.prisma.challengeRun.findFirst({ where: { attemptId, review: { isNot: null } }, orderBy: { tryNumber: 'desc' }, include: { review: true } });
    if (!run?.review || !run.repoOwner || !run.repoName || !run.finalSha) throw new Error(`Tentativa ${attemptId} em DEFENSE sem revisão do código`);
    const previous = await this.prisma.defenseSession.findFirst({ where: { attemptId, tryNumber: session.tryNumber - 1 } });
    if (!(await this.budget.allow(attemptId, 'question'))) return;

    const lang = turns.length ? sessionLocale(turns) : (locale ?? 'pt');
    const files = await this.code.loadReviewed({ owner: run.repoOwner, name: run.repoName, sha: run.finalSha }, run.review.omittedFiles as string[]);
    const body: AiSchemas['DefenseQuestionRequest'] = {
      track: attempt.track,
      locale: lang,
      files,
      investigationPoints: run.review.investigationPoints as AiSchemas['InvestigationPoint'][],
      // Respostas do candidato seguem como dados; o `ai` as delimita no prompt (DEF-10).
      history: turns.map((turn) => ({ question: turn.question, answer: turn.answer })),
      previousQuestions: previous ? turnsOf(previous).map((turn) => turn.question) : [],
      index: index + 1,
      total: session.totalQuestions,
    };
    const result = await unwrapAi(this.ai.POST('/v1/defense/question', { body }));
    await this.budget.record(attemptId, result.usage);

    const turn: StoredTurn = { index: index + 1, question: result.question, anchor: result.anchor, answer: '', answeredAt: null, expired: false, locale: lang };
    // DEF-05: os 4 minutos (60 s no demo) contam a partir de agora, quando a pergunta existe para o candidato.
    const deadlineAt = new Date(Date.now() + this.timing.defenseAnswerMs);
    await this.prisma.defenseSession.updateMany({
      where: { id: session.id, deadlineVersion: session.deadlineVersion, finishedAt: null },
      data: { turns: json([...turns, turn]), answerDeadlineAt: deadlineAt, deadlineVersion: { increment: 1 } },
    });
  }

  /** Depois da retomada pelo admin: refaz o que o job parado deixou pendente nesta etapa. */
  async afterResume(attemptId: string): Promise<void> {
    const session = await this.prisma.defenseSession.findFirst({ where: { attemptId, finishedAt: null }, orderBy: { tryNumber: 'desc' } });
    if (!session?.startedAt) return;
    const turns = turnsOf(session);
    if (!openTurn(turns) && !allTurnsClosed(turns, session.totalQuestions)) await this.enqueueQuestion(attemptId, session.id, turns.length, sessionLocale(turns));
  }

  private async view(attempt: Attempt, session: DefenseSession, locale: Locale, now: Date) {
    const turns = turnsOf(session);
    const status = defenseStatus({ ...session, turns });
    const open = openTurn(turns);
    const previous = status === 'RETRY_AVAILABLE' ? await this.prisma.defenseSession.findFirst({ where: { attemptId: attempt.id, tryNumber: session.tryNumber - 1 } }) : null;
    const scored = status === 'RETRY_AVAILABLE' ? previous : session;
    const result =
      scored?.finishedAt && scored.score !== null
        ? { score: scored.score, passed: scored.score >= 60, outcome: outcomeOf(scored.score, scored.tryNumber) }
        : null;

    return {
      status,
      tryNumber: usedTries(session),
      maxTries: MAX_STAGE_TRIES,
      unlockedAt: session.unlockedAt.toISOString(),
      startDeadlineAt: session.startDeadlineAt.toISOString(),
      startedAt: session.startedAt?.toISOString() ?? null,
      totalQuestions: session.totalQuestions,
      turns: closedTurns(turns).map(({ index, question, anchor, answer, answeredAt, expired }) => ({
        index,
        question,
        anchor: { path: anchor.path, startLine: anchor.startLine, endLine: anchor.endLine },
        answer,
        answeredAt,
        expired,
      })),
      current: open && session.answerDeadlineAt ? { index: open.index, question: open.question, anchor: open.anchor, deadlineAt: session.answerDeadlineAt.toISOString() } : null,
      generatingQuestion: status === 'IN_PROGRESS' && !open,
      rubric: DEFENSE_RUBRIC.map(({ id, label, weight }) => ({ id, label: label[locale], weight })),
      result,
      serverTime: now.toISOString(),
    };
  }
}
