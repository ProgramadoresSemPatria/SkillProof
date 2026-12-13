// Certificado de demonstração: uma pessoa fictícia que passou pelas três etapas, com o certificado emitido pelo
// mesmo caminho real (IssueService, chave de assinatura do ambiente), para ver a página de verificação e o PDF.
// `pnpm seed:demo-certificate`. Só para ambiente local: grava no banco do DATABASE_URL.
// Idempotente: se a conta de demonstração já tem certificado, só mostra o código. A senha é sorteada e aparece
// uma única vez, quando a conta é criada; nunca fica no código.
import { randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { HashingService } from '../src/features/auth/services/hashing.service';
import { IssueService } from '../src/features/certificates/services/issue.service';
import { SigningKeyService } from '../src/features/certificates/services/signing-key.service';
import { loadConfig } from '../src/infra/config/config';
import { PrismaService } from '../src/infra/prisma/prisma.service';
import { finalScore } from '../src/features/results/domain/scores';

const EMAIL = 'ana.demonstracao@example.com';
const NAME = 'Ana Demonstração';
const REPO_OWNER = 'ana-demonstracao';
const REPO_NAME = 'skillproof-ai-engineer-d3m0';
const FINAL_SHA = 'd3m0c0de5a1e0b7d4c1f9a2e5b8c3d6f0a1b2c3d';
const STEP_TESTS = [
  ['test_retrieves_top_k', 'test_filters_by_threshold', 'test_empty_index', 'test_seed_documents', 'test_ranking_order', 'test_chunk_ids'],
  ['test_cites_existing_chunk', 'test_schema_valid', 'test_answer_language', 'test_no_uncited_claims', 'test_multi_chunk_citation', 'test_seed_fields', 'test_max_tokens'],
  ['test_refuses_below_threshold', 'test_retries_invalid_json', 'test_retry_limit', 'test_refusal_message', 'test_seed_refusal_cases'],
];
const THEORY_QUESTIONS = 15;
const THEORY_CORRECT = 13;
const DEFENSE_SCORES = [23, 21, 17, 13, 12] as const;
const DEFENSE_IDS = ['CODE_UNDERSTANDING', 'DECISION_JUSTIFICATION', 'CONCEPT_MASTERY', 'PROBLEM_IDENTIFICATION', 'IMPROVEMENT_PROPOSALS'];
const DEFENSE_MAX = [25, 25, 20, 15, 15];
const REVIEW_SCORES = [5, 6, 3, 4] as const;
const REVIEW_IDS = ['CORRECTNESS', 'DESIGN', 'READABILITY', 'TRACK_SPECIFIC'];

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000);

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Recusado: este script cria uma conta fictícia e não roda com NODE_ENV=production.');
  }
  const prisma = new PrismaService();
  await prisma.$connect();
  try {
    const existing = await prisma.user.findUnique({ where: { email: EMAIL }, include: { attempts: { include: { certificate: true } } } });
    const certificate = existing?.attempts.find((a) => a.certificate)?.certificate;
    if (certificate) {
      console.log(`Já existe. Código: ${certificate.code}`);
      return;
    }
    if (existing) throw new Error(`${EMAIL} já existe sem certificado; apague essa conta e rode de novo`);

    const theory = Math.round((THEORY_CORRECT / THEORY_QUESTIONS) * 100);
    const challenge = 60 + REVIEW_SCORES.reduce((a, b) => a + b, 0); // 3 etapas × 20 pontos + revisão
    const defense = DEFENSE_SCORES.reduce((a, b) => a + b, 0);
    const final = finalScore(theory, challenge, defense);
    if (!final.approved) throw new Error('As notas de demonstração não aprovam; ajuste o script');

    const password = randomBytes(9).toString('base64url');
    const user = await prisma.user.create({ data: { name: NAME, email: EMAIL, passwordHash: await new HashingService().hash(password) } });

    const attempt = await prisma.attempt.create({
      data: {
        userId: user.id,
        track: 'AI_ENGINEER',
        status: 'APPROVED',
        theoryScore: theory,
        challengeScore: challenge,
        defenseScore: defense,
        finalScore: final.score,
        theoryTries: 1,
        challengeTries: 1,
        defenseTries: 1,
      },
    });
    await prisma.theorySession.create({
      data: {
        attemptId: attempt.id,
        tryNumber: 1,
        questions: Array.from({ length: THEORY_QUESTIONS }, (_, i) => ({ questionId: `demo-${i + 1}`, version: 1, optionOrder: ['a', 'b', 'c', 'd'] })),
        answers: Array.from({ length: THEORY_QUESTIONS }, (_, i) => ({ index: i + 1, optionId: 'a', correct: i < THEORY_CORRECT, answeredAt: minutesAgo(300 - i).toISOString(), expired: false })),
        currentIndex: THEORY_QUESTIONS,
        score: theory,
        startedAt: minutesAgo(305),
        finishedAt: minutesAgo(280),
      },
    });
    const run = await prisma.challengeRun.create({
      data: {
        attemptId: attempt.id,
        tryNumber: 1,
        seed: 'd3m0-91b2',
        variant: 'a',
        repoOwner: REPO_OWNER,
        repoName: REPO_NAME,
        repoUrl: `https://github.com/${REPO_OWNER}/${REPO_NAME}`,
        provisionStatus: 'READY',
        stepsDone: 3,
        currentStep: 3,
        finalSha: FINAL_SHA,
        deadlineAt: minutesAgo(180),
        closedAt: minutesAgo(190),
      },
    });
    await prisma.stepSubmission.createMany({
      data: STEP_TESTS.map((tests, i) => ({
        challengeRunId: run.id,
        step: i + 1,
        sha: FINAL_SHA,
        status: 'ACCEPTED' as const,
        testResults: tests.map((name) => ({ name, passed: true })),
        createdAt: minutesAgo(250 - i * 20),
        decidedAt: minutesAgo(249 - i * 20),
      })),
    });
    await prisma.codeReview.create({
      data: {
        challengeRunId: run.id,
        score: REVIEW_SCORES.reduce((a, b) => a + b, 0),
        criteria: {
          summary: 'Separação clara entre busca e geração, com testes que cobrem os casos de recusa.',
          items: REVIEW_IDS.map((id, i) => ({
            id,
            label: { pt: `Critério ${id}`, en: `Criterion ${id}` },
            score: REVIEW_SCORES[i],
            maxScore: 10,
            justification: `Justificativa de demonstração para ${id}.`,
            citations: [{ path: 'src/retriever.py', startLine: 1, endLine: 5 }],
          })),
        },
        investigationPoints: [{ path: 'src/retriever.py', startLine: 40, endLine: 43, topic: 'Limiar fixo de similaridade' }],
        omittedFiles: [],
        model: 'demonstracao',
      },
    });
    await prisma.defenseSession.create({
      data: {
        attemptId: attempt.id,
        tryNumber: 1,
        unlockedAt: minutesAgo(185),
        startDeadlineAt: minutesAgo(185 - 24 * 60),
        startedAt: minutesAgo(170),
        totalQuestions: 6,
        currentIndex: 6,
        score: defense,
        finishedAt: minutesAgo(150),
        turns: Array.from({ length: 6 }, (_, i) => ({
          index: i + 1,
          question: `Pergunta de demonstração ${i + 1} sobre o código?`,
          anchor: { path: 'src/retriever.py', startLine: 40, endLine: 43, snippet: 'def retrieve(query, k=4):' },
          answer: `Resposta de demonstração ${i + 1}.`,
          answeredAt: minutesAgo(165 - i * 2).toISOString(),
          expired: false,
          locale: 'pt',
        })),
        evaluation: {
          score: defense,
          criteria: DEFENSE_IDS.map((id, i) => ({
            id,
            score: DEFENSE_SCORES[i],
            maxScore: DEFENSE_MAX[i],
            label: { pt: `Critério ${id}`, en: `Criterion ${id}` },
            justification: `Justificativa de demonstração para ${id}.`,
            quotes: [{ turnIndex: 1, text: 'trecho de demonstração' }],
          })),
          turnAssessments: [{ turnIndex: 1, assessment: 'Justificou com experimento próprio.' }],
        } satisfies Prisma.InputJsonObject,
      },
    });
    await prisma.timelineEvent.createMany({
      data: [
        { kind: 'ATTEMPT_STARTED', at: minutesAgo(310) },
        { kind: 'THEORY_DONE', at: minutesAgo(280) },
        { kind: 'REPO_CREATED', at: minutesAgo(270) },
        { kind: 'STEP_ACCEPTED', at: minutesAgo(249), data: { step: 1 } },
        { kind: 'STEP_ACCEPTED', at: minutesAgo(229), data: { step: 2 } },
        { kind: 'STEP_ACCEPTED', at: minutesAgo(209), data: { step: 3 } },
        { kind: 'CHALLENGE_CLOSED', at: minutesAgo(190) },
        { kind: 'DEFENSE_DONE', at: minutesAgo(150) },
      ].map((e) => ({ ...e, attemptId: attempt.id })),
    });

    await new IssueService(prisma, new SigningKeyService(loadConfig())).issue({ attemptId: attempt.id });
    const issued = await prisma.certificate.findUniqueOrThrow({ where: { attemptId: attempt.id } });
    console.log(`Código do certificado: ${issued.code}`);
    console.log(`Conta de demonstração: ${EMAIL}`);
    console.log(`Senha (aparece só agora): ${password}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
