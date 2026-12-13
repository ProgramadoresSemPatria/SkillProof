// Guia do desafio no GitHub (arquivo protegido): abre a issue e comenta o resultado dos testes.
// É só orientação. A nota vem do run do grade.yml e do artefato, lidos pela plataforma (AD-003).
const fs = require('fs');

const TITLE = 'Desafio SkillProof';
const tag = (name) => `<!-- skillproof:${name} -->`;

// STEPS.md em blocos: o texto de abertura e uma seção por etapa (`## Etapa N: ...`).
function readSteps() {
  const parts = fs.readFileSync('STEPS.md', 'utf8').split(/^(?=## Etapa \d)/m);
  // A seção `## Como rodar`, depois da última etapa, não faz parte dela.
  const upToNextSection = (part) => part.split(/^(?=## (?!Etapa \d))/m)[0].trim();
  return { intro: parts[0].trim(), steps: parts.slice(1).map(upToNextSection) };
}

// No template ainda não há seed: o commit de configuração da plataforma é quem a grava.
function isConfigured() {
  return JSON.parse(fs.readFileSync('skillproof.config.json', 'utf8')).seed !== 'local';
}

async function findIssue({ github, context }) {
  const issues = await github.paginate(github.rest.issues.listForRepo, { ...context.repo, state: 'all', per_page: 100 });
  return issues.find((issue) => !issue.pull_request && issue.title === TITLE);
}

async function ensureIssue({ github, context }) {
  const found = await findIssue({ github, context });
  if (found) return found;
  const { intro, steps } = readSteps();
  const body = `${intro}\n\n---\n\n${steps[0]}\n\n${tag('step:1')}`;
  const { data } = await github.rest.issues.create({ ...context.repo, title: TITLE, body });
  return data;
}

async function start({ github, context }) {
  if (isConfigured()) await ensureIssue({ github, context });
}

function table(results, sha) {
  const rows = results.steps.map((step) => {
    const tests = step.tests.map((test) => `${test.passed ? '✅' : '❌'} \`${test.name}\``).join('<br>');
    return `| ${step.step} | ${step.passed}/${step.total} | ${tests} |`;
  });
  return [`## Resultado dos testes · \`${sha.slice(0, 7)}\``, '', '| Etapa | Passou | Testes |', '| --- | --- | --- |', ...rows].join('\n');
}

async function report({ github, context, resultsPath }) {
  if (!isConfigured()) return;
  const issue = await ensureIssue({ github, context });
  const comment = (body) => github.rest.issues.createComment({ ...context.repo, issue_number: issue.number, body });
  const sha = context.sha;

  if (!fs.existsSync(resultsPath)) {
    await comment(`## Sem resultado · \`${sha.slice(0, 7)}\`\n\nOs testes não geraram resultado. Veja o log do run em **Actions**.`);
    return;
  }
  const results = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
  const { steps } = readSteps();
  const comments = await github.paginate(github.rest.issues.listComments, { ...context.repo, issue_number: issue.number, per_page: 100 });
  const posted = (name) => comments.some((c) => c.body.includes(tag(name)));

  await comment(table(results, sha));

  // Etapa passou inteira: mostra a próxima, uma vez; passou a última: parabeniza, uma vez.
  for (const step of results.steps) {
    if (step.total === 0 || step.passed !== step.total) continue;
    const next = steps[step.step];
    if (next && !posted(`step:${step.step + 1}`)) {
      await comment(`### ✅ Etapa ${step.step} concluída nos testes\n\nEnvie a etapa ${step.step} na plataforma e siga para a próxima.\n\n---\n\n${next}\n\n${tag(`step:${step.step + 1}`)}`);
    } else if (!next && !posted('done')) {
      await comment(`### 🎉 As ${steps.length} etapas passaram nos testes\n\nEnvie a etapa ${step.step} na plataforma para fechar o desafio.\n\n${tag('done')}`);
    }
  }
}

module.exports = { start, report };
