// Testa o guia da issue (.github/scripts/guide.cjs) com um `github` falso: node --test grader/unit
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const guide = require('../../.github/scripts/guide.cjs');

function repo(seed) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guide-'));
  fs.mkdirSync(path.join(dir, '.github/steps'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'skillproof.config.json'), JSON.stringify({ seed, variant: 'a', slug: { separator: '_' }, steps: [{ number: 1, title: 'Soma' }, { number: 2, title: 'Slug' }, { number: 3 }] }));
  [1, 2, 3].forEach((n) => fs.writeFileSync(path.join(dir, `.github/steps/${n}-step.md`), `## Etapa ${n}\n\ntexto ${n} com {{separator}}\n`));
  process.chdir(dir);
  const issues = [];
  const comments = [];
  const workflows = [];
  const closed = [];
  const github = {
    paginate: async (fn, params) => (fn === 'issues' ? issues : comments.filter((c) => c.issue_number === params.issue_number)),
    rest: {
      issues: {
        listForRepo: 'issues',
        listComments: 'comments',
        create: async ({ title, body }) => {
          const issue = { number: issues.length + 1, title, body };
          issues.push(issue);
          return { data: issue };
        },
        createComment: async ({ issue_number, body }) => comments.push({ issue_number, body }),
        update: async ({ issue_number, state }) => closed.push(`${state} #${issue_number}`),
      },
      actions: {
        enableWorkflow: async ({ workflow_id }) => workflows.push(`enable ${workflow_id}`),
        disableWorkflow: async ({ workflow_id }) => workflows.push(`disable ${workflow_id}`),
      },
    },
  };
  const context = { repo: { owner: 'ana', repo: 'desafio' }, payload: { workflow_run: { head_sha: 'abcdef123456' } } };
  return { github, context, issues, comments, workflows, closed };
}

const results = (...passed) => {
  const file = path.join(process.cwd(), 'results.json');
  const steps = passed.map((p, i) => ({ step: i + 1, passed: p, total: 2, tests: [{ name: `t${i + 1}`, passed: p === 2 }] }));
  fs.writeFileSync(file, JSON.stringify({ steps }));
  return file;
};

test('não abre a issue enquanto o repositório ainda é o template (seed local)', async () => {
  const { github, context, issues, workflows } = repo('local');
  await guide.start({ github, context });
  assert.equal(issues.length, 0);
  assert.equal(workflows.length, 0);
});

test('abre a issue com o Codespaces e só a etapa 1, e desliga as etapas 2 e 3, uma única vez', async () => {
  const { github, context, issues, workflows } = repo('ab12-cd34');
  await guide.start({ github, context });
  await guide.start({ github, context });
  assert.equal(issues.length, 1);
  assert.equal(issues[0].title, 'Desafio SkillProof · Etapa 1: Soma');
  assert.match(issues[0].body, /codespaces\.new\/ana\/desafio\?quickstart=1/);
  assert.match(issues[0].body, /texto 1 com _/);
  assert.match(issues[0].body, /Etapa 1 de 3\*\* 🟩⬜⬜/);
  assert.match(issues[0].body, /\[!NOTE\]/);
  assert.doesNotMatch(issues[0].body, /^## Etapa 1/m); // o título da issue já diz a etapa
  assert.doesNotMatch(issues[0].body, /texto 2/);
  assert.deepEqual(workflows, ['disable 2-step.yml', 'disable 3-step.yml']);
});

test('etapa incompleta só comenta a tabela e não mexe nos workflows', async () => {
  const { github, context, comments, workflows } = repo('ab12-cd34');
  await guide.report({ github, context, n: 1, resultsPath: results(1, 0, 0) });
  assert.equal(comments.length, 1);
  assert.match(comments[0].body, /Etapa 1/);
  assert.match(comments[0].body, /abcdef1/);
  assert.deepEqual(workflows, []);
});

test('etapa que passou fecha a issue, abre a da próxima com um botão e troca o workflow, uma única vez', async () => {
  const { github, context, issues, comments, workflows, closed } = repo('ab12-cd34');
  const resultsPath = results(2, 0, 0);
  await guide.report({ github, context, n: 1, resultsPath });
  await guide.report({ github, context, n: 1, resultsPath });
  assert.equal(issues.length, 2);
  assert.equal(issues[1].title, 'Desafio SkillProof · Etapa 2: Slug');
  assert.match(issues[1].body, /texto 2 com _/);
  assert.doesNotMatch(issues[0].body, /texto 2/);
  const passed = comments.filter((c) => c.issue_number === 1 && c.body.includes('passou nos testes'));
  assert.equal(passed.length, 1);
  assert.match(passed[0].body, /\(https:\/\/github\.com\/ana\/desafio\/issues\/2\)/);
  assert.match(passed[0].body, /img\.shields\.io/);
  assert.deepEqual(closed, ['closed #1']);
  assert.deepEqual(workflows, ['disable 1-step.yml', 'enable 2-step.yml', 'disable 1-step.yml', 'enable 2-step.yml']);
});

test('o resultado de cada etapa vai para a issue da própria etapa', async () => {
  const { github, context, comments } = repo('ab12-cd34');
  await guide.report({ github, context, n: 2, resultsPath: results(2, 1, 0) });
  assert.equal(comments.length, 1);
  assert.match(comments[0].body, /Etapa 2/);
  assert.equal(comments[0].issue_number, 1);
});

test('última etapa passando parabeniza uma única vez e não liga outra', async () => {
  const { github, context, issues, comments, workflows } = repo('ab12-cd34');
  const resultsPath = results(2, 2, 2);
  await guide.report({ github, context, n: 3, resultsPath });
  await guide.report({ github, context, n: 3, resultsPath });
  assert.equal(comments.filter((c) => c.body.includes('🎉')).length, 1);
  assert.equal(issues.length, 1);
  assert.ok(workflows.every((w) => w === 'disable 3-step.yml'));
});

test('sem resultado da etapa avisa em vez de falhar', async () => {
  const { github, context, comments } = repo('ab12-cd34');
  await guide.report({ github, context, n: 1, resultsPath: 'nao-existe.json' });
  assert.match(comments[0].body, /sem resultado/);
});

test('marcador sem valor no passo é erro, não texto solto', async () => {
  const { github, context } = repo('ab12-cd34');
  fs.writeFileSync('.github/steps/1-step.md', 'texto {{naoExiste}}');
  await assert.rejects(guide.start({ github, context }), /marcador sem valor: \{\{naoExiste\}\}/);
});
