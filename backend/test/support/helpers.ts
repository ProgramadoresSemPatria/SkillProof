import type { INestApplication } from '@nestjs/common';
import type { PrismaClient } from '@prisma/client';
import nock from 'nock';
import { vi } from 'vitest';
import { CHALLENGE_CODE_SOURCE, type ChallengeCodeSource, type RepoRef } from '../../src/review/challenge-code-source';

export const AI_URL = 'http://ai.test';

export async function waitFor<T>(read: () => Promise<T | null | false | undefined>, timeoutMs = 20_000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = await read();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('timeout esperando o job');
}

/** Apaga tudo o que os specs de fluxo criam, filhos antes dos pais. */
export async function resetDb(prisma: PrismaClient) {
  await prisma.timelineEvent.deleteMany();
  await prisma.integritySignal.deleteMany();
  await prisma.adminAlert.deleteMany();
  await prisma.certificate.deleteMany();
  await prisma.codeReview.deleteMany();
  await prisma.stepSubmission.deleteMany();
  await prisma.push.deleteMany();
  await prisma.challengeRun.deleteMany();
  await prisma.defenseSession.deleteMany();
  await prisma.theorySession.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.attempt.deleteMany();
  await prisma.user.deleteMany();
}

export function usage(costUsdMicros = 1_000) {
  return { inputTokens: 1000, outputTokens: 200, cacheReadTokens: 0, cacheWriteTokens: 0, costUsdMicros, model: 'claude-haiku-5-5' };
}

export const llmFailure = { type: 'about:blank', title: 'Anthropic API unavailable', status: 502, code: 'LLM_UNAVAILABLE' };

const cite = [{ path: 'src/retriever.py', startLine: 1, endLine: 5 }];

/** Resposta do `/v1/review` com os 4 critérios; a nota é a soma, como o `ai` calcula. */
export function reviewResponse(scores: [number, number, number, number] = [5, 6, 3, 4], overrides: Record<string, unknown> = {}) {
  const ids = ['CORRECTNESS', 'DESIGN', 'READABILITY', 'TRACK_SPECIFIC'];
  return {
    criteria: ids.map((id, i) => ({ id, score: scores[i], maxScore: 10, justification: `Justificativa de ${id}`, citations: cite })),
    score: scores.reduce((a, b) => a + b, 0),
    summary: 'Separação clara entre busca e geração.',
    investigationPoints: [{ path: 'src/retriever.py', startLine: 40, endLine: 43, topic: 'Limiar fixo descarta perguntas curtas' }],
    omittedFiles: [],
    usage: usage(),
    ...overrides,
  };
}

/** Repositório em memória que a T36 substituirá pelo Octokit: `ChallengeCodeSource` simulado. */
export class FakeCodeSource implements ChallengeCodeSource {
  readonly reads: string[] = [];
  constructor(private readonly files: Record<string, string>) {}
  listFiles() {
    return Promise.resolve(Object.entries(this.files).map(([path, content]) => ({ path, size: Buffer.byteLength(content) })));
  }
  readFile(_ref: RepoRef, path: string) {
    this.reads.push(path);
    return Promise.resolve(this.files[path]!);
  }
}

export const CANDIDATE_FILES = {
  'src/retriever.py': 'def retrieve(query, k=4):\n    return []\n',
  'src/answer.py': 'def answer(query):\n    return ""\n',
  'tests/test_mine_x.py': 'def test_x():\n    assert True\n',
  'uv.lock': 'lock',
  'data/docs.json': '[]',
  '.github/workflows/grade.yml': 'name: grade',
};

/** Aponta a porta `ChallengeCodeSource` do app para o repositório simulado. */
export function useCodeSource(app: INestApplication, source: ChallengeCodeSource) {
  const real = app.get<ChallengeCodeSource>(CHALLENGE_CODE_SOURCE);
  vi.spyOn(real, 'listFiles').mockImplementation((ref) => source.listFiles(ref));
  vi.spyOn(real, 'readFile').mockImplementation((ref, path) => source.readFile(ref, path));
}

export function nockAi() {
  return nock(AI_URL);
}
