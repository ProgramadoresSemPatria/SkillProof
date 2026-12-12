import { describe, expect, it } from 'vitest';
import { pipelineOf, type PipelineSubmission } from './pipeline';

const at = (minute: number) => new Date(Date.UTC(2026, 11, 12, 14, minute));
const sub = (data: Partial<PipelineSubmission> & { status: string }): PipelineSubmission => ({ step: 1, createdAt: at(0), workflowRunId: null, testResults: null, ...data });
const tests = (...passed: boolean[]) => passed.map((p, i) => ({ name: `t${i}`, passed: p }));

describe('pipelineOf', () => {
  it('sem envio para o SHA não há pipeline conhecido', () => {
    expect(pipelineOf([])).toBeNull();
  });

  it('envio aguardando sem run conhecido é PENDING; com run em execução é RUNNING', () => {
    expect(pipelineOf([sub({ status: 'PENDING_PIPELINE' })])).toEqual({ status: 'PENDING', steps: [] });
    expect(pipelineOf([sub({ status: 'PENDING_PIPELINE', workflowRunId: 99n })])).toEqual({ status: 'RUNNING', steps: [] });
  });

  it('envio sem run depois da espera é NOT_FOUND', () => {
    expect(pipelineOf([sub({ status: 'PIPELINE_NOT_FOUND' })])).toEqual({ status: 'NOT_FOUND', steps: [] });
  });

  it('envio recusado por arquivos não leu o pipeline', () => {
    expect(pipelineOf([sub({ status: 'REJECTED_FILES' })])).toBeNull();
  });

  it('resultado lido vira COMPLETED com os testes de cada etapa, valendo o envio mais recente da etapa', () => {
    const view = pipelineOf([
      sub({ status: 'REJECTED_TESTS', step: 2, createdAt: at(3), testResults: tests(true, false, false) }),
      sub({ status: 'REJECTED_TESTS', step: 1, createdAt: at(1), testResults: tests(false, false) }),
      sub({ status: 'ACCEPTED', step: 1, createdAt: at(2), testResults: tests(true, true) }),
    ]);
    expect(view?.status).toBe('COMPLETED');
    expect(view?.steps.map(({ step, passed, total }) => [step, passed, total])).toEqual([[1, 2, 2], [2, 1, 3]]);
  });
});
