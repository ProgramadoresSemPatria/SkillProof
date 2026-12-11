import { describe, expect, it } from 'vitest';
import { MAX_FILE_BYTES, MAX_TOTAL_BYTES, selectCodeFiles } from './code-files';

const file = (path: string, size = 100) => ({ path, size });

describe('selectCodeFiles', () => {
  it('REV-01 envia só o código da solução, em ordem estável', () => {
    const paths = selectCodeFiles([
      file('src/retriever.py'),
      file('src/answer.py'),
      file('tests/test_mine_x.py'),
      file('node_modules/x/index.js'),
      file('uv.lock'),
      file('package-lock.json'),
      file('logo.png'),
      file('data/docs.json'),
      file('.github/workflows/grade.yml'),
      file('grader/tests/step1/test_a.py'),
      file('Dockerfile.app'),
      file('STEPS.md'),
      file('skillproof.config.json'),
    ]);

    expect(paths).toEqual(['src/answer.py', 'src/retriever.py', 'tests/test_mine_x.py']);
  });

  it('REV-01 pula arquivos vazios ou grandes e respeita o teto total do corpo', () => {
    const big = MAX_TOTAL_BYTES / 15;
    const paths = selectCodeFiles([
      file('a.py', MAX_FILE_BYTES + 1),
      file('b.py', 0),
      ...Array.from({ length: 16 }, (_, i) => file(`c${String(i).padStart(2, '0')}.py`, big)),
    ]);

    expect(paths).toHaveLength(15);
    expect(paths).not.toContain('a.py');
    expect(paths).not.toContain('b.py');
  });
});
