import type { StoredTest } from './step-submission';

export interface PipelineSubmission {
  step: number;
  status: string;
  createdAt: Date;
  workflowRunId: bigint | null;
  testResults: unknown;
}

export interface PipelineView {
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'NOT_FOUND';
  steps: { step: number; passed: number; total: number; tests: StoredTest[] }[];
}

/**
 * `lastPush.pipeline` (só informativo): o que o `grade.yml` do SHA do último push mostrou, derivado dos envios de etapa
 * feitos com esse SHA (cujo resultado já veio da API do GitHub, CHAL-12). Sem envio para o SHA, ou com o envio
 * recusado por arquivos (o pipeline nem chegou a ser lido), não há o que mostrar.
 */
export function pipelineOf(submissions: readonly PipelineSubmission[]): PipelineView | null {
  const ordered = [...submissions].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const latestByStep = new Map<number, PipelineSubmission>();
  for (const submission of ordered) {
    if (submission.testResults) latestByStep.set(submission.step, submission);
  }
  const steps = [...latestByStep.values()]
    .sort((a, b) => a.step - b.step)
    .map(({ step, testResults }) => {
      const tests = testResults as StoredTest[];
      return { step, passed: tests.filter((t) => t.passed).length, total: tests.length, tests };
    });
  if (steps.length) return { status: 'COMPLETED', steps };

  const last = ordered.at(-1);
  if (last?.status === 'PENDING_PIPELINE') return { status: last.workflowRunId === null ? 'PENDING' : 'RUNNING', steps: [] };
  if (last?.status === 'PIPELINE_NOT_FOUND') return { status: 'NOT_FOUND', steps: [] };
  return null;
}
