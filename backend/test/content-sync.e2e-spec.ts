import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { stringify } from 'yaml';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ContentError, syncContent } from '../src/infra/content/sync';

// Conteúdo de teste gerado aqui: o `content/` real é de outro dono (T65, T67, T69).
const question = (n: number) => ({
  id: `ai-${String(n).padStart(3, '0')}`,
  prompt: { pt: `Pergunta ${n}?`, en: `Question ${n}?` },
  options: ['a', 'b', 'c', 'd'].map((id) => ({ id, text: { pt: `Opção ${id}`, en: `Option ${id}` } })),
  answer: 'b',
  tags: ['llm'],
});

const step = (n: number) => ({
  title: { pt: `Etapa ${n}`, en: `Step ${n}` },
  objective: { pt: 'Objetivo', en: 'Goal' },
  instructions: { pt: 'Faça', en: 'Do it' },
  allowedFiles: [`src/step${n}.py`],
  tests: [`test_step${n}`],
});

describe('T31 sincronização do conteúdo versionado', () => {
  const prisma = new PrismaClient();
  const root = join(__dirname, 'fixtures');
  let dir: string;

  function write(questions: unknown[], steps: unknown[], statement: unknown = { pt: 'Projeto', en: 'Project' }) {
    const base = join(dir, 'ai-engineer');
    mkdirSync(base, { recursive: true });
    writeFileSync(join(base, 'questions.yaml'), stringify({ questions }));
    writeFileSync(join(base, 'challenge.yaml'), stringify({ statement, steps }));
  }

  const bank = (n: number) => Array.from({ length: n }, (_, i) => question(i + 1));
  const steps = () => [1, 2, 3].map(step);

  async function rejection(promise: Promise<unknown>): Promise<ContentError> {
    const error = await promise.then(() => null, (e: unknown) => e);
    expect(error).toBeInstanceOf(ContentError);
    return error as ContentError;
  }

  beforeEach(async () => {
    await prisma.question.deleteMany();
    mkdirSync(root, { recursive: true });
    dir = mkdtempSync(join(root, '.content-'));
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  afterAll(async () => {
    await prisma.question.deleteMany();
    await prisma.$disconnect();
  });

  it('THEO-01 banco com 39 questões é recusado e nada é gravado', async () => {
    write(bank(39), steps());

    const error = await rejection(syncContent(prisma, dir));

    expect(error.problems.join('\n')).toContain('39 questões; mínimo 40');
    expect(await prisma.question.count()).toBe(0);
  });

  it('THEO-01 questão alterada vira nova versão e só a versão atual fica ativa', async () => {
    write(bank(40), steps());
    expect(await syncContent(prisma, dir)).toEqual([{ track: 'AI_ENGINEER', questions: 40, created: 40 }]);
    const before = await prisma.question.findFirstOrThrow({ where: { id: 'ai-007' } });

    // Mesmo conteúdo: nenhuma versão nova.
    expect((await syncContent(prisma, dir))[0]!.created).toBe(0);

    const changed = bank(40);
    changed[6] = { ...changed[6]!, answer: 'c' };
    write(changed, steps());
    expect((await syncContent(prisma, dir))[0]!.created).toBe(1);

    const versions = await prisma.question.findMany({ where: { id: 'ai-007' }, orderBy: { active: 'asc' } });
    expect(versions).toHaveLength(2);
    expect(versions[0]).toMatchObject({ version: before.version, active: false });
    expect(versions[1]).toMatchObject({ track: 'AI_ENGINEER', active: true, content: expect.objectContaining({ answer: 'c' }) });
    expect(versions[1]!.version).not.toBe(before.version);
    expect(await prisma.question.count({ where: { track: 'AI_ENGINEER', active: true } })).toBe(40);
  });

  it('CHAL-07 etapa sem arquivos permitidos é recusada', async () => {
    const broken = steps();
    broken[1] = { ...broken[1]!, allowedFiles: [] };
    write(bank(40), broken);

    const error = await rejection(syncContent(prisma, dir));

    expect(error.problems).toEqual([expect.stringMatching(/etapa 2: sem arquivos permitidos$/)]);
    expect(await prisma.question.count()).toBe(0);
  });

  it('CHAL-07 enunciado sem a versão em inglês é recusado e nada é gravado', async () => {
    write(bank(40), steps(), { pt: 'Só em português' });

    const error = await rejection(syncContent(prisma, dir));

    expect(error.problems).toEqual([expect.stringMatching(/enunciado \(statement\) sem pt e en$/)]);
    expect(await prisma.question.count()).toBe(0);
  });

  it('CHAL-07 desafio precisa de 3 etapas, cada uma com testes', async () => {
    write(bank(40), [step(1), { ...step(2), tests: [] }]);

    const error = await rejection(syncContent(prisma, dir));

    expect(error.problems).toEqual([expect.stringContaining('2 etapas; o desafio tem 3'), expect.stringMatching(/etapa 2: sem testes$/)]);
  });
});
