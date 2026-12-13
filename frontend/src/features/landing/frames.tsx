import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { CountUp } from './count-up';
import { formatClock, type LandingFacts } from './facts';
import { ProductFrame } from './ui';
import { useFormatDuration } from './use-format-duration';

/**
 * Telas do produto desenhadas em HTML, e não em imagem: o texto fica nítido em qualquer tela e segue o idioma.
 * As notas são de exemplo, mas possíveis no produto e coerentes entre si: teoria 80 (12 de 15), desafio 86 (60 dos
 * testes, que só valem 0, 20, 40 ou 60, mais 26 da revisão), defesa 85 (a soma da rubrica abaixo), e
 * 0,2 × 80 + 0,4 × 86 + 0,4 × 85 = 84,4, que arredonda para 84 (RES-01). Contagens e relógios vêm de `facts`,
 * para acompanhar o modo demo.
 */

/** Nome e repositório fictícios dos exemplos. */
const SAMPLE_HOLDER = 'Marina Duarte';
/** Mesmo formato dos repositórios criados pelo desafio: `skillproof-<trilha>-<4 hex>`. */
const SAMPLE_REPO = 'github.com/marina-duarte/skillproof-ai-engineer-7f3a';

/**
 * Quanto do prazo ainda resta em cada relógio de exemplo. Proporções, e não tempos fixos, para o relógio
 * caber no prazo real também no modo demo.
 */
const SAMPLE_REMAINING = { defenseAnswer: 0.8, theoryQuestion: 0.9, challenge: 0.69 } as const;
const SAMPLE_CODE = 'SKP-7F3K-Q9DM';

/* Cores de sintaxe do trecho de código: fora dos tokens de propósito, só existem aqui. */
const SYNTAX = {
  kw: 'text-[#c792ea]',
  fn: 'text-[#82aaff]',
  num: 'text-[#f78c6c]',
  comment: 'text-fg-subtle',
} as const;

type Token = string | { kind: keyof typeof SYNTAX; text: string };

function CodeLine({ number, tokens, highlight = false }: { number: number; tokens: Token[]; highlight?: boolean }) {
  return (
    <span className={`flex min-h-[22px] gap-[18px] px-4 ${highlight ? 'bg-purple-soft' : ''}`}>
      <span aria-hidden="true" className="w-[22px] shrink-0 text-right text-fg-faint select-none">
        {number}
      </span>
      <code className="text-fg">
        {tokens.map((token, index) =>
          typeof token === 'string' ? (
            token
          ) : (
            <span key={index} className={SYNTAX[token.kind]}>
              {token.text}
            </span>
          ),
        )}
      </code>
    </span>
  );
}

/** Hero: a defesa técnica, com a pergunta citando a linha destacada do repositório. */
export function HeroDefenseFrame({ facts }: { facts: LandingFacts }) {
  const t = useTranslations('Home.heroFrame');
  const total = facts.defenseQuestionCount;
  const kw = (text: string) => ({ kind: 'kw', text }) as const;
  const num = (text: string) => ({ kind: 'num', text }) as const;

  return (
    <ProductFrame
      title={t('title')}
      tag={<span className="text-warn">{t('remaining', { time: formatClock(facts.defenseAnswerSeconds * SAMPLE_REMAINING.defenseAnswer) })}</span>}
    >
      {/* Uma coluna só: no hero a tela ocupa metade da largura. A pergunta cita o trecho, que vem logo abaixo. */}
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        {/* Quem olha a landing pela primeira vez entende de cara que é um exemplo e quem fala em cada bloco. */}
        <p className="rounded-option border border-dashed border-card-border px-4 py-2.5 text-small leading-normal text-fg-muted">
          <span className="font-semibold text-fg">{t('exampleLabel')}</span> {t('explainer')}
        </p>
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center gap-2 text-caption text-fg-muted">
            <span className="rounded-full bg-purple-soft px-2 py-0.5 font-semibold text-lilac">{t('asker')}</span>
            {t('counter', { current: Math.min(3, total), total })}
          </span>
          <p className="rounded-[4px_14px_14px_14px] border border-card-border bg-option px-[18px] py-4 text-[0.9375rem] leading-[1.6] text-fg">
            {t.rich('question', {
              code: (chunks: ReactNode) => <code className="font-mono text-code text-lilac">{chunks}</code>,
            })}
          </p>
        </div>
        <span className="-mb-2 text-caption text-fg-muted">{t('snippet')}</span>
        <div className="overflow-hidden rounded-option border border-card-border">
          <div className="border-b border-card-border px-4 py-2.5 font-mono text-caption text-fg-muted">
            src/retriever.py · @a1c9e3f
          </div>
          <pre className="overflow-x-auto bg-canvas py-3 font-mono text-code leading-[22px] [mask-image:linear-gradient(to_right,#000_calc(100%-1.5rem),transparent)]">
            <CodeLine number={42} tokens={[kw('def'), ' ', { kind: 'fn', text: 'retrieve' }, '(query: str, k: int = ', num('5'), '):']} />
            <CodeLine number={43} tokens={['    emb = embed(query)']} />
            <CodeLine number={44} tokens={['    hits = index.search(emb, top_k=k * ', num('2'), ')']} />
            <CodeLine number={45} tokens={['    ', { kind: 'comment', text: `# ${t('codeComment')}` }]} />
            <CodeLine
              number={46}
              highlight
              tokens={['    hits = [h ', kw('for'), ' h ', kw('in'), ' hits ', kw('if'), ' h.score >= ', num('0.25'), ']']}
            />
            <CodeLine number={47} tokens={['    ', kw('return'), ' rerank(query, hits)[:k]']} />
          </pre>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="rounded-full bg-pass-bg px-2 py-0.5 text-caption font-semibold text-pass">{t('you')}</span>
          <p className="max-w-[440px] rounded-[14px_4px_14px_14px] border border-purple/35 bg-purple-soft px-[18px] py-4 text-[0.9375rem] leading-[1.6] text-fg">
            {t('answer')}
          </p>
        </div>
      </div>
    </ProductFrame>
  );
}

const THEORY_OPTIONS = ['a', 'b', 'c'] as const;
const THEORY_SELECTED = 'b';

export function TheoryFrame({ facts }: { facts: LandingFacts }) {
  const t = useTranslations('Home.theoryFrame');
  const total = facts.theoryQuestionCount;
  const current = Math.min(7, total);

  return (
    <ProductFrame title={t('title', { count: total })}>
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex justify-between gap-4 text-[0.8125rem] text-fg-muted">
          <span>{t('counter', { current, total })}</span>
          <span className="font-mono text-warn">
            {formatClock(facts.theoryQuestionSeconds * SAMPLE_REMAINING.theoryQuestion)}
          </span>
        </div>
        <div aria-hidden="true" className="h-1 rounded-full bg-option">
          <div className="h-full rounded-full bg-purple" style={{ width: `${(current / total) * 100}%` }} />
        </div>
        <p className="text-body leading-[1.6] text-fg">{t('question')}</p>
        <ol className="flex flex-col gap-2.5">
          {THEORY_OPTIONS.map((option) => {
            const selected = option === THEORY_SELECTED;
            return (
              <li
                key={option}
                className={`flex items-center gap-3.5 rounded-control border px-4 py-3.5 text-small leading-normal text-fg ${
                  selected ? 'border-purple bg-purple-soft' : 'border-card-border bg-option'
                }`}
              >
                <span aria-hidden="true" className={`font-mono text-[0.8125rem] ${selected ? 'text-lilac' : 'text-fg-muted'}`}>
                  {option.toUpperCase()}
                </span>
                {t(`options.${option}`)}
              </li>
            );
          })}
        </ol>
      </div>
    </ProductFrame>
  );
}

const CHALLENGE_STEPS = [
  { key: 'one', run: 'grade.yml · run #4182', score: '20/20', done: true },
  { key: 'two', run: 'grade.yml · run #4190', score: '20/20', done: true },
  { key: 'three', run: null, score: '—', done: false },
] as const;

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-3" aria-hidden="true" focusable="false">
      <path d="m5 12 5 5L20 7" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ChallengeFrame({ facts }: { facts: LandingFacts }) {
  const t = useTranslations('Home.challengeFrame');
  const formatDuration = useFormatDuration();

  return (
    <ProductFrame title={t('title', { duration: formatDuration(facts.challengeSeconds) })} tag={t('tag')}>
      <div className="flex flex-col gap-1.5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 font-mono text-[0.8125rem]">
          <span className="min-w-0 truncate text-fg">{SAMPLE_REPO}</span>
          <span className="text-warn">{formatClock(facts.challengeSeconds * SAMPLE_REMAINING.challenge)}</span>
        </div>
        <ol>
          {CHALLENGE_STEPS.map((step) => (
            <li key={step.key} className="flex items-center gap-3.5 border-t border-card-border py-3.5">
              {step.done ? (
                <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-pass-bg text-pass">
                  <CheckIcon />
                  <span className="sr-only">{t('passed')}</span>
                </span>
              ) : (
                <span aria-hidden="true" className="size-[22px] shrink-0 rounded-full border-2 border-warn" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-small font-medium text-fg">{t(`steps.${step.key}`)}</p>
                <p className="font-mono text-caption text-fg-muted">{step.run ?? t('running')}</p>
              </div>
              <span className="font-mono text-small text-fg">{step.score}</span>
            </li>
          ))}
        </ol>
        <p className="mt-2.5 rounded-control bg-option px-3.5 py-3 text-[0.8125rem] leading-normal text-fg-muted">
          {t.rich('refused', {
            file: (chunks: ReactNode) => <span className="font-mono text-fg">{chunks}</span>,
          })}
        </p>
      </div>
    </ProductFrame>
  );
}

/** Rubrica da defesa (DEF-08): o máximo de cada critério é o seu peso. */
const DEFENSE_CRITERIA = [
  { key: 'understanding', score: 22, max: 25 },
  { key: 'justification', score: 21, max: 25 },
  { key: 'concepts', score: 17, max: 20 },
  { key: 'problems', score: 12, max: 15 },
  { key: 'improvements', score: 13, max: 15 },
] as const;

export function DefenseRubricFrame() {
  const t = useTranslations('Home.defenseFrame');

  return (
    <ProductFrame title={t('title')} tag={t('tag')}>
      <ul data-bars="" className="flex flex-col gap-[18px] p-5 sm:p-6">
        {DEFENSE_CRITERIA.map((criterion, index) => (
          <li key={criterion.key} className="flex flex-col gap-2">
            <div className="flex justify-between gap-4 text-small">
              <span className="text-fg-muted">{t(`criteria.${criterion.key}`)}</span>
              <span className="font-mono text-fg">
                {/* Mesmo tempo e curva das barras (`landing-motion.tsx`: 0,9 s, power3.out, 0,08 s entre uma e outra, a partir de 80% da tela). */}
                <CountUp value={String(criterion.score)} duration={900} delay={index * 80} rootMargin="0px 0px -20% 0px" />
                <span className="text-fg-muted">/{criterion.max}</span>
              </span>
            </div>
            <div aria-hidden="true" className="h-1 rounded-full bg-option">
              {/* `data-bar`: enche quando a tela aparece (`landing-motion.tsx`), uma barra depois da outra. */}
              <div
                data-bar=""
                className="h-full rounded-full bg-purple"
                style={{ width: `${(criterion.score / criterion.max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </ProductFrame>
  );
}

export function VerificationFrame() {
  const t = useTranslations('Home.verifyFrame');
  const rows = [
    { key: 'holder', value: SAMPLE_HOLDER },
    { key: 'role', value: 'AI Engineer' },
    { key: 'final', value: '84 / 100' },
    { key: 'stages', value: '80 · 86 · 85' },
    { key: 'tests', value: t('values.tests') },
    { key: 'validity', value: t('values.validity') },
  ] as const;

  return (
    <ProductFrame title={t('title')}>
      <div className="flex flex-col gap-[18px] p-5 sm:p-6">
        <div className="flex items-center gap-3.5 rounded-option bg-pass-bg p-4">
          <svg viewBox="0 0 24 24" className="size-7 shrink-0 text-pass" aria-hidden="true" focusable="false">
            <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
            <path d="m8.5 12 2.5 2.5 4.5-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div>
            <p className="text-body font-semibold text-pass">{t('valid')}</p>
            <p className="font-mono text-caption text-fg-muted">Ed25519 · {SAMPLE_CODE}</p>
          </div>
        </div>
        <dl>
          {rows.map((row) => (
            <div key={row.key} className="flex justify-between gap-4 border-t border-card-border py-3 text-small">
              <dt className="text-fg-muted">{t(`rows.${row.key}`)}</dt>
              <dd className="text-right text-fg">{row.value}</dd>
            </div>
          ))}
        </dl>
        <ul className="flex flex-wrap gap-2">
          {(['repo', 'questions', 'timeline'] as const).map((chip) => (
            <li key={chip} className="rounded-lg border border-card-border px-2.5 py-1.5 text-caption text-fg-muted">
              {t(`chips.${chip}`)}
            </li>
          ))}
        </ul>
      </div>
    </ProductFrame>
  );
}
