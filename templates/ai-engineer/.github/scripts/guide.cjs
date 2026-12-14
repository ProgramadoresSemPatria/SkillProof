// Guia do desafio no GitHub (arquivo protegido): abre a issue com o Codespaces e a etapa 1 e, a cada
// run do grade.yml, comenta o resultado da etapa e libera a próxima (workflow N-step.yml).
// É só orientação. A nota vem do run do grade.yml e do artefato, lidos pela plataforma (AD-003).
const fs = require('fs');

const TITLE = 'Desafio SkillProof';
const tag = (name) => `<!-- skillproof:${name} -->`;
const config = () => JSON.parse(fs.readFileSync('skillproof.config.json', 'utf8'));

// No template ainda não há seed: o commit de configuração da plataforma é quem a grava.
const isConfigured = () => config().seed !== 'local';

// Valores dos marcadores {{nome}} dos passos: seed, variant e as folhas da variante, como o fillSteps da plataforma.
function markerValues() {
  const values = {};
  const walk = (node, key) => {
    if (Array.isArray(node)) {
      if (node.every((item) => typeof item !== 'object')) values[key] = node.join(', ');
    } else if (node && typeof node === 'object') {
      Object.entries(node).forEach(([k, v]) => walk(v, k));
    } else if (key) {
      values[key] = String(node);
    }
  };
  walk(config());
  return values;
}

function stepText(n) {
  const values = markerValues();
  return fs.readFileSync(`.github/steps/${n}-step.md`, 'utf8').trim().replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!(name in values)) throw new Error(`.github/steps/${n}-step.md: marcador sem valor: {{${name}}}`);
    return values[name];
  });
}

const stepCount = () => fs.readdirSync('.github/steps').filter((file) => /^\d+-step\.md$/.test(file)).length;

function intro({ owner, repo }) {
  return [
    '👋 Esta issue guia o seu desafio. A cada push na `main`, os testes da plataforma rodam no GitHub Actions e o resultado de cada etapa aparece aqui, como comentário.',
    '',
    '### 💻 Abra o código no VS Code online',
    '',
    'Clique no botão para abrir o repositório no GitHub Codespaces, com a configuração padrão. O código roda no navegador, sem instalar nada.',
    '',
    `[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/${owner}/${repo}?quickstart=1)`,
    '',
    '> A nota vem da plataforma SkillProof, não desta issue: depois de cada etapa, use **Enviar etapa N** lá.',
  ].join('\n');
}

async function setWorkflow({ github, context }, n, enabled) {
  const call = enabled ? github.rest.actions.enableWorkflow : github.rest.actions.disableWorkflow;
  try {
    await call({ ...context.repo, workflow_id: `${n}-step.yml` });
  } catch (error) {
    console.warn(`${n}-step.yml: ${error.message}`);
  }
}

async function ensureIssue({ github, context }) {
  const issues = await github.paginate(github.rest.issues.listForRepo, { ...context.repo, state: 'all', per_page: 100 });
  const found = issues.find((issue) => !issue.pull_request && issue.title === TITLE);
  if (found) return { issue: found, created: false };
  const body = `${intro(context.repo)}\n\n---\n\n${stepText(1)}\n\n${tag('step:1')}`;
  const { data } = await github.rest.issues.create({ ...context.repo, title: TITLE, body });
  return { issue: data, created: true };
}

// Workflow "Step 0": abre a issue e deixa só a etapa 1 ligada; as outras se ligam quando a anterior passa.
async function start({ github, context }) {
  if (!isConfigured()) return;
  const { created } = await ensureIssue({ github, context });
  if (!created) return;
  for (let n = 2; n <= stepCount(); n++) await setWorkflow({ github, context }, n, false);
}

function table(step, sha) {
  const rows = step.tests.map((test) => `| ${test.passed ? '✅' : '❌'} | \`${test.name}\` |`);
  return [`## Etapa ${step.step} · testes · \`${sha.slice(0, 7)}\``, '', `${step.passed} de ${step.total} passaram.`, '', '| | Teste |', '| --- | --- |', ...rows].join('\n');
}

// Workflow "Step N": roda depois do grade.yml. Comenta os testes da etapa N e, se todos passaram, libera a N+1.
async function report({ github, context, n, resultsPath }) {
  if (!isConfigured()) return;
  const { issue } = await ensureIssue({ github, context });
  const comment = (body) => github.rest.issues.createComment({ ...context.repo, issue_number: issue.number, body });
  const sha = context.payload.workflow_run.head_sha;

  const results = fs.existsSync(resultsPath) ? JSON.parse(fs.readFileSync(resultsPath, 'utf8')) : null;
  const own = results?.steps.find((step) => step.step === n);
  if (!own) {
    await comment(`## Etapa ${n} · sem resultado · \`${sha.slice(0, 7)}\`\n\nOs testes não geraram resultado. Veja o log do run em **Actions**.`);
    return;
  }
  await comment(table(own, sha));
  if (own.total === 0 || own.passed !== own.total) return;

  const last = n >= stepCount();
  const name = last ? 'done' : `step:${n + 1}`;
  const comments = await github.paginate(github.rest.issues.listComments, { ...context.repo, issue_number: issue.number, per_page: 100 });
  if (!comments.some((c) => c.body.includes(tag(name)))) {
    const body = last
      ? `### 🎉 As ${n} etapas passaram nos testes\n\nEnvie a etapa ${n} na plataforma para fechar o desafio.`
      : `### ✅ Etapa ${n} passou nos testes\n\nEnvie a etapa ${n} na plataforma e siga para a próxima.\n\n---\n\n${stepText(n + 1)}`;
    await comment(`${body}\n\n${tag(name)}`);
  }
  await setWorkflow({ github, context }, n, false);
  if (!last) await setWorkflow({ github, context }, n + 1, true);
}

module.exports = { start, report };
