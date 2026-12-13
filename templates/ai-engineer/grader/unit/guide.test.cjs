// Testa o guia da issue (.github/scripts/guide.cjs) com um `github` falso: node --test grader/unit
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const guide = require('../../.github/scripts/guide.cjs');
const STEPS = '# Título\n\nIntro.\n\n## Etapa 1: A\n\ntexto 1\n\n## Etapa 2: B\n\ntexto 2\n\n## Como rodar\n\ncomando\n';

function repo(seed) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guide-'));
  fs.writeFileSync(path.join(dir, 'STEPS.md'), STEPS);
  fs.writeFileSync(path.join(dir, 'skillproof.config.json'), JSON.stringify({ seed }));
  process.chdir(dir);
  const issues = [];
  const comments = [];
  const github = {
    paginate: async (fn) => (fn === 'issues' ? issues : comments),
    rest: {
      issues: {
        listForRepo: 'issues',
        listComments: 'comments',
        create: async ({ title, body }) => {
          const issue = { number: 1, title, body };
          issues.push(issue);
          return { data: issue };
        },
        createComment: async ({ body }) => comments.push({ body }),
      },
    },
  };
  return { github, issues, comments, context: { repo: { owner: 'o', repo: 'r' }, sha: 'abcdef123456' } };
}

const results = (...passed) => {
  const file = path.join(process.cwd(), 'results.json');
  const steps = passed.map((p, i) => ({ step: i + 1, passed: p, total: 2, tests: [{ name: `t${i}`, passed: p === 2 }] }));
  fs.writeFileSync(file, JSON.stringify({ steps }));
  return file;
};

test('não abre a issue enquanto o repositório ainda é o template (seed local)', async () => {
  const { github, context, issues } = repo('local');
  await guide.start({ github, context });
  assert.equal(issues.length, 0);
});

test('abre a issue uma vez, com a introdução e só a etapa 1', async () => {
  const { github, context, issues } = repo('ab12-cd34');
  await guide.start({ github, context });
  await guide.start({ github, context });
  assert.equal(issues.length, 1);
  assert.match(issues[0].body, /Intro\./);
  assert.match(issues[0].body, /texto 1/);
  assert.doesNotMatch(issues[0].body, /texto 2/);
});

test('comenta a tabela e libera a etapa 2 uma única vez', async () => {
  const { github, context, comments } = repo('ab12-cd34');
  const resultsPath = results(2, 0);
  await guide.report({ github, context, resultsPath });
  assert.match(comments[0].body, /abcdef1/);
  assert.match(comments[1].body, /texto 2/);
  assert.doesNotMatch(comments[1].body, /Como rodar|comando/);
  await guide.report({ github, context, resultsPath });
  assert.equal(comments.filter((c) => c.body.includes('texto 2')).length, 1);
});

test('etapa incompleta não libera a próxima', async () => {
  const { github, context, comments } = repo('ab12-cd34');
  await guide.report({ github, context, resultsPath: results(1, 0) });
  assert.equal(comments.length, 1);
});

test('última etapa passando parabeniza uma única vez', async () => {
  const { github, context, comments } = repo('ab12-cd34');
  const resultsPath = results(2, 2);
  await guide.report({ github, context, resultsPath });
  await guide.report({ github, context, resultsPath });
  assert.equal(comments.filter((c) => c.body.includes('🎉')).length, 1);
});

test('sem arquivo de resultado avisa em vez de falhar', async () => {
  const { github, context, comments } = repo('ab12-cd34');
  await guide.report({ github, context, resultsPath: 'nao-existe.json' });
  assert.match(comments[0].body, /Sem resultado/);
});
