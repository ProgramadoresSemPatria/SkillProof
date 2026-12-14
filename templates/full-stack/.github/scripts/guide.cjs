// Guia do desafio no GitHub (arquivo protegido): abre a issue da etapa 1 (com o Codespaces) e, a cada
// run do grade.yml, comenta o resultado da etapa. Quando ela passa, fecha a issue, abre a da próxima
// etapa, aponta para ela com um botão e libera o workflow N-step.yml.
// É só orientação. A nota vem do run do grade.yml e do artefato, lidos pela plataforma (AD-003).
const fs = require('fs');

const TITLE = 'Desafio SkillProof';
const tag = (name) => `<!-- skillproof:${name} -->`;
const config = () => JSON.parse(fs.readFileSync('skillproof.config.json', 'utf8'));

const issueTitle = (n) => {
  const title = config().steps.find((step) => step.number === n)?.title;
  return `${TITLE} · Etapa ${n}${title ? `: ${title}` : ''}`;
};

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

// O título da issue já traz "Etapa N: nome", então o `## Etapa N: ...` do texto da etapa é descartado.
function stepText(n) {
  const values = markerValues();
  return fs.readFileSync(`.github/steps/${n}-step.md`, 'utf8').trim().replace(/^## Etapa \d+.*\n+/, '').replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!(name in values)) throw new Error(`.github/steps/${n}-step.md: marcador sem valor: {{${name}}}`);
    return values[name];
  });
}

const stepCount = () => fs.readdirSync('.github/steps').filter((file) => /^\d+-step\.md$/.test(file)).length;

const progress = (n) => `**Etapa ${n} de ${stepCount()}** ${'🟩'.repeat(n)}${'⬜'.repeat(stepCount() - n)}`;
const note = (n) =>
  `> [!NOTE]\n> A nota vem da plataforma SkillProof, não desta issue. Depois do push na \`main\`, use **Enviar etapa ${n}** lá.`;

function intro({ owner, repo }, n) {
  return [
    progress(n),
    '',
    '👋 **Bem-vindo ao seu desafio!** A cada push na `main`, os testes da plataforma rodam no GitHub Actions e o resultado da etapa aparece aqui, como comentário. Quando ela passa, esta issue fecha e a próxima abre.',
    '',
    '### 💻 Abra o código no VS Code online',
    '',
    'Clique no botão para abrir o repositório no GitHub Codespaces, com a configuração padrão. O código roda no navegador, sem instalar nada.',
    '',
    `[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/${owner}/${repo}?quickstart=1)`,
    '',
    note(n),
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

// Uma issue por etapa, achada pelo marcador `skillproof:step:N` no corpo (o título é só texto).
async function ensureIssue({ github, context }, n) {
  const issues = await github.paginate(github.rest.issues.listForRepo, { ...context.repo, state: 'all', per_page: 100 });
  const found = issues.find((issue) => !issue.pull_request && issue.body?.includes(tag(`step:${n}`)));
  if (found) return { issue: found, created: false };
  const head = n === 1 ? intro(context.repo, n) : `${progress(n)}\n\n${note(n)}`;
  const body = `${head}\n\n---\n\n${stepText(n)}\n\n${tag(`step:${n}`)}`;
  const { data } = await github.rest.issues.create({ ...context.repo, title: issueTitle(n), body });
  return { issue: data, created: true };
}

// Workflow "Step 0": abre a issue e deixa só a etapa 1 ligada; as outras se ligam quando a anterior passa.
async function start({ github, context }) {
  if (!isConfigured()) return;
  const { created } = await ensureIssue({ github, context }, 1);
  if (!created) return;
  for (let n = 2; n <= stepCount(); n++) await setWorkflow({ github, context }, n, false);
}

// GitHub não tem botão em issue: o botão é uma imagem com link, como o do Codespaces.
const button = (n, url) =>
  `[![Ir para a etapa ${n}](https://img.shields.io/badge/Pr%C3%B3xima%20etapa-Etapa%20${n}%20%E2%86%92-1f883d?style=for-the-badge&labelColor=197935)](${url})`;

function table(step, sha) {
  const rows = step.tests.map((test) => `| ${test.passed ? '✅' : '❌'} | \`${test.name}\` |`);
  return [`## Etapa ${step.step} · testes · \`${sha.slice(0, 7)}\``, '', `${step.passed} de ${step.total} passaram.`, '', '| | Teste |', '| --- | --- |', ...rows].join('\n');
}

// Workflow "Step N": roda depois do grade.yml. Comenta os testes na issue da etapa N e, se todos passaram,
// fecha essa issue, abre a da N+1 (com o botão para ela) e libera o workflow da N+1.
async function report({ github, context, n, resultsPath }) {
  if (!isConfigured()) return;
  const { issue } = await ensureIssue({ github, context }, n);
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
  const marker = tag(`passed:${n}`);
  const comments = await github.paginate(github.rest.issues.listComments, { ...context.repo, issue_number: issue.number, per_page: 100 });
  if (!comments.some((c) => c.body.includes(marker))) {
    let body = `### 🎉 As ${n} etapas passaram nos testes\n\nEnvie a etapa ${n} na plataforma para fechar o desafio.`;
    if (!last) {
      const { issue: next } = await ensureIssue({ github, context }, n + 1);
      const url = `https://github.com/${context.repo.owner}/${context.repo.repo}/issues/${next.number}`;
      body = `### ✅ Etapa ${n} passou nos testes\n\nEnvie a etapa ${n} na plataforma e siga para a próxima, que tem a própria issue.\n\n${button(n + 1, url)}`;
    }
    await comment(`${body}\n\n${marker}`);
    await github.rest.issues.update({ ...context.repo, issue_number: issue.number, state: 'closed', state_reason: 'completed' });
  }
  await setWorkflow({ github, context }, n, false);
  if (!last) await setWorkflow({ github, context }, n + 1, true);
}

module.exports = { start, report };
