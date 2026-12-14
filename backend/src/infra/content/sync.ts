import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { PrismaClient, type Prisma, type Track } from '@prisma/client';
import { parse } from 'yaml';
import { MAX_STEPS } from '../../features/results/domain/scores';

/**
 * `pnpm content:sync [dir]`: valida `content/<trilha>/{questions,challenge}.yaml` e faz upsert
 * versionado em `Question` (THEO-01, CHAL-07). Formato:
 *
 *   questions.yaml  questions: [{ id, prompt: {pt, en}, options: [{ id, text: {pt, en} }], answer, tags? }]  (40+)
 *   challenge.yaml  steps: [{ title: {pt, en}, objective: {pt, en}, instructions: {pt, en}, allowedFiles: [..], tests: [..] }]  (3)
 *
 * Qualquer erro recusa tudo, antes de gravar.
 */

export const MIN_QUESTIONS = 40;

/** Desafio do modo demo (DEMO-04): fica em `content/demo`, sem questões nem trilha. */
export const DEMO_DIR = 'demo';

export const TRACK_DIRS: Record<string, Track> = {
  'ai-engineer': 'AI_ENGINEER',
  'full-stack': 'FULL_STACK',
  'data-engineer': 'DATA_ENGINEER',
};

type Text = { pt: string; en: string };

export interface QuestionContent {
  prompt: Text;
  options: Array<{ id: string; text: Text }>;
  answer: string;
  tags: string[];
}

export interface TrackContent {
  track: Track;
  questions: Array<{ id: string; version: string; content: QuestionContent }>;
}

export class ContentError extends Error {
  constructor(readonly problems: string[]) {
    super(`Conteúdo inválido:\n- ${problems.join('\n- ')}`);
  }
}

const isString = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const isText = (v: unknown): v is Text => isString((v as Text | null)?.pt) && isString((v as Text | null)?.en);
const isStringList = (v: unknown): v is string[] => Array.isArray(v) && v.length > 0 && v.every(isString);
const text = (t: Text): Text => ({ pt: t.pt, en: t.en });

function readYaml(file: string, problems: string[]): Record<string, unknown> | null {
  if (!existsSync(file)) {
    problems.push(`${file}: arquivo ausente`);
    return null;
  }
  try {
    return (parse(readFileSync(file, 'utf-8')) ?? {}) as Record<string, unknown>;
  } catch (error) {
    problems.push(`${file}: YAML inválido (${(error as Error).message})`);
    return null;
  }
}

function readQuestions(file: string, problems: string[]): TrackContent['questions'] {
  const doc = readYaml(file, problems);
  if (!doc) return [];
  const list: unknown[] = Array.isArray(doc.questions) ? doc.questions : [];
  if (list.length < MIN_QUESTIONS) problems.push(`${file}: ${list.length} questões; mínimo ${MIN_QUESTIONS} (THEO-01)`);

  const seen = new Set<string>();
  const out: TrackContent['questions'] = [];
  list.forEach((item, i) => {
    const q = (item ?? {}) as Record<string, unknown>;
    const options = Array.isArray(q.options) ? (q.options as Array<Record<string, unknown> | null>) : [];
    const optionIds = options.map((o) => o?.id);
    const errors = [
      !isString(q.id) && 'sem id',
      isString(q.id) && seen.has(q.id) && 'id repetido',
      !isText(q.prompt) && 'enunciado sem pt e en',
      options.length < 2 && 'menos de 2 alternativas',
      !options.every((o) => isString(o?.id) && isText(o?.text)) && 'alternativa sem id ou sem texto pt e en',
      new Set(optionIds).size !== optionIds.length && 'alternativas com id repetido',
      !optionIds.includes(q.answer) && 'resposta não é uma das alternativas',
      q.tags !== undefined && !(Array.isArray(q.tags) && q.tags.every(isString)) && 'tags inválidas',
    ].filter(Boolean);
    if (errors.length) {
      problems.push(`${file}: questão ${isString(q.id) ? q.id : `#${i + 1}`}: ${errors.join(', ')}`);
      return;
    }
    seen.add(q.id as string);
    // Chaves em ordem fixa: a versão (hash) não muda só porque o YAML reordenou chaves.
    const content: QuestionContent = {
      prompt: text(q.prompt as Text),
      options: options.map((o) => ({ id: o!.id as string, text: text(o!.text as Text) })),
      answer: q.answer as string,
      tags: (q.tags as string[] | undefined) ?? [],
    };
    const version = createHash('sha256').update(JSON.stringify(content)).digest('hex').slice(0, 16);
    out.push({ id: q.id as string, version, content });
  });
  return out;
}

function checkChallenge(file: string, problems: string[]): void {
  const doc = readYaml(file, problems);
  if (!doc) return;
  // A API manda o enunciado ao web e à revisão da IA: sem pt e en, a tela do desafio daria 500.
  if (!isText(doc.statement)) problems.push(`${file}: enunciado (statement) sem pt e en`);
  const steps: unknown[] = Array.isArray(doc.steps) ? doc.steps : [];
  if (steps.length !== MAX_STEPS) problems.push(`${file}: ${steps.length} etapas; o desafio tem ${MAX_STEPS} (CHAL-07)`);
  steps.forEach((item, i) => {
    const s = (item ?? {}) as Record<string, unknown>;
    const errors = [
      !isText(s.title) && 'título sem pt e en',
      !isText(s.objective) && 'objetivo sem pt e en',
      !isText(s.instructions) && 'instruções sem pt e en',
      !isStringList(s.allowedFiles) && 'sem arquivos permitidos',
      !isStringList(s.tests) && 'sem testes',
    ].filter(Boolean);
    if (errors.length) problems.push(`${file}: etapa ${i + 1}: ${errors.join(', ')}`);
  });
}

/** Lê e valida as trilhas presentes em `dir`; lança ContentError com todos os problemas. */
export function loadContent(dir: string): TrackContent[] {
  const problems: string[] = [];
  const tracks: TrackContent[] = [];
  for (const [folder, track] of Object.entries(TRACK_DIRS)) {
    const base = join(dir, folder);
    if (!existsSync(base)) continue;
    // O questions.yaml vem do repositório privado: sem ele, a trilha fica de fora e o resto sincroniza.
    if (!existsSync(join(base, 'questions.yaml'))) {
      console.warn(`${join(base, 'questions.yaml')}: arquivo ausente; trilha ${track} ignorada`);
      continue;
    }
    const questions = readQuestions(join(base, 'questions.yaml'), problems);
    checkChallenge(join(base, 'challenge.yaml'), problems);
    tracks.push({ track, questions });
  }
  // O desafio do modo demo é opcional: sem a pasta, o DEMO_MODE não tem desafio e o provisionamento falha com o conteúdo ausente.
  const hasDemo = existsSync(join(dir, DEMO_DIR));
  if (hasDemo) {
    checkChallenge(join(dir, DEMO_DIR, 'challenge.yaml'), problems);
    readYaml(join(dir, DEMO_DIR, 'rubric.yaml'), problems);
  }
  if (!tracks.length && !hasDemo) problems.push(`${dir}: nenhuma trilha (${Object.keys(TRACK_DIRS).join(', ')})`);
  if (problems.length) throw new ContentError(problems);
  return tracks;
}

/**
 * Questão alterada vira nova versão (id + hash); só as versões presentes no YAML ficam ativas
 * para o sorteio. As antigas continuam no banco: a tentativa guarda id e versão que o candidato viu.
 */
export async function syncContent(prisma: PrismaClient, dir: string) {
  const tracks = loadContent(dir);
  const ops: Prisma.PrismaPromise<{ count: number }>[] = [];
  for (const { track, questions } of tracks) {
    ops.push(
      prisma.question.updateMany({ where: { track }, data: { active: false } }),
      prisma.question.createMany({
        data: questions.map(({ id, version, content }) => ({ id, version, track, content: content as unknown as Prisma.InputJsonValue })),
        skipDuplicates: true,
      }),
      prisma.question.updateMany({ where: { track, OR: questions.map(({ id, version }) => ({ id, version })) }, data: { active: true } }),
    );
  }
  const results = await prisma.$transaction(ops);
  return tracks.map(({ track, questions }, i) => ({ track, questions: questions.length, created: results[i * 3 + 1]!.count }));
}

if (require.main === module) {
  const dir = resolve(process.argv[2] ?? join(__dirname, '../../../../content'));
  const prisma = new PrismaClient();
  syncContent(prisma, dir)
    .then((report) => {
      for (const r of report) console.log(`${r.track}: ${r.questions} questões, ${r.created} versões novas`);
    })
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
