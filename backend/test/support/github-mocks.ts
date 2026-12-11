import nock from 'nock';
import { encryptToken } from '../../src/github/token-crypto';

export const GH_TOKEN = 'gho_ana';
export const BASE_SHA_TEMPLATE = 'b'.repeat(40);
export const CONFIG_COMMIT = 'c'.repeat(40);
export const TEMPLATE_CONFIG = JSON.stringify({ seed: 'local', variant: 'local', steps: [{ number: 1, allowedFiles: ['src/a.py'] }] });
export const TEMPLATE_STEPS = 'Variante `{{variant}}` · seed `{{seed}}` · topK {{topK}}';

const api = () => nock('https://api.github.com', { reqheaders: { authorization: `token ${GH_TOKEN}` } });
const REPO = /^\/repos\/ana\/(skillproof-ai-engineer-[0-9a-f]{4})/;

export function tokenKey() {
  return Buffer.from(process.env.GITHUB_TOKEN_KEY!, 'base64');
}

export function encryptedGhToken() {
  return encryptToken(GH_TOKEN, tokenKey());
}

export interface ProvisionCapture {
  repoName?: string;
  generateBody?: Record<string, unknown>;
  treeBody?: { base_tree: string; tree: { path: string; content: string }[] };
  commitBody?: { message: string; parents: string[] };
  hookBody?: { events: string[]; config: { url: string; secret: string } };
  calls: string[];
}

/** O GitHub que a T37 enxerga: cria o repo, lê o template, grava a configuração e cria o webhook. */
export function mockProvision({ webhook = 'ok' as 'ok' | 'invalid', repo = true } = {}): ProvisionCapture {
  const seen: ProvisionCapture = { calls: [] };
  if (repo) {
    api()
      .post('/repos/matheuscostabeber/skillproof-template-ai-engineer/generate', (body) => {
        seen.calls.push('generate');
        seen.generateBody = body;
        seen.repoName = body.name;
        return true;
      })
      // Um reply com (uri, body) trava com o fetch do Node no nock 15: o corpo vem do matcher acima.
      .reply(201, () => ({ name: seen.repoName, html_url: `https://github.com/ana/${seen.repoName}`, owner: { login: 'ana' } }));
  }
  api().get(REPO).reply(200, { default_branch: 'main' });
  api()
    .get(new RegExp(`${REPO.source}/branches/main$`))
    .reply(200, () => ({ commit: { sha: BASE_SHA_TEMPLATE } }));
  api().get(new RegExp(`${REPO.source}/contents/skillproof\\.config\\.json`)).query(true).reply(200, TEMPLATE_CONFIG);
  api().get(new RegExp(`${REPO.source}/contents/STEPS\\.md`)).query(true).reply(200, TEMPLATE_STEPS);
  api().get(new RegExp(`${REPO.source}/git/ref/heads%2Fmain`)).reply(200, { object: { sha: BASE_SHA_TEMPLATE } });
  api().get(new RegExp(`${REPO.source}/git/commits/${BASE_SHA_TEMPLATE}`)).reply(200, { sha: BASE_SHA_TEMPLATE, tree: { sha: 't0' } });
  api()
    .post(new RegExp(`${REPO.source}/git/trees`), (body) => {
      seen.treeBody = body;
      return true;
    })
    .reply(201, { sha: 't1' });
  api()
    .post(new RegExp(`${REPO.source}/git/commits`), (body) => {
      seen.calls.push('config-commit');
      seen.commitBody = body;
      return true;
    })
    .reply(201, { sha: CONFIG_COMMIT });
  api().patch(new RegExp(`${REPO.source}/git/refs/heads%2Fmain`)).reply(200, {});
  const hook = api().post(new RegExp(`${REPO.source}/hooks`), (body) => {
    seen.calls.push('webhook');
    seen.hookBody = body;
    return true;
  });
  if (webhook === 'ok') {
    hook.reply(201, { id: 4242 });
  } else {
    hook.reply(422, { message: 'Validation Failed: url is not reachable' });
  }
  return seen;
}
