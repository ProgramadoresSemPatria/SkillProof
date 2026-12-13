import { posix } from 'node:path';

export const GRADE_WORKFLOW_PATH = '.github/workflows/grade.yml';

export interface WorkflowRun {
  path: string;
  event: string;
  headSha: string;
  status: 'queued' | 'in_progress' | 'completed';
  conclusion: string | null;
  createdAt: Date;
  hostedRunner: boolean;
}

export interface StepResults {
  sha: string;
  tests: { name: string; passed: boolean }[];
}

export interface SubmissionInput {
  sha: string;
  changedFiles: string[];
  allowedFiles: string[];
  // Da definição versionada da etapa na plataforma, nunca do artefato.
  expectedTests: readonly string[];
  run?: WorkflowRun | null;
  results?: StepResults | null;
  pushReceivedAt?: Date | null;
  now: Date;
  pipelineTimeoutMs: number;
  deadline: Date;
}

export type SubmissionVerdict =
  | { status: 'IGNORED_LATE' }
  | { status: 'REJECTED_FILES'; forbiddenFiles: string[] }
  | { status: 'PIPELINE_NOT_FOUND' }
  | { status: 'PENDING_PIPELINE' }
  | {
      status: 'REJECTED_RUN';
      reason: 'WRONG_WORKFLOW' | 'WRONG_SHA' | 'WRONG_EVENT' | 'SELF_HOSTED' | 'NOT_SUCCESSFUL_RUN' | 'MISSING_RESULTS' | 'RESULTS_SHA_MISMATCH' | 'TEST_SET_MISMATCH';
    }
  | { status: 'REJECTED_TESTS'; failedTests: string[] }
  | { status: 'ACCEPTED' };

function isAllowed(file: string, allowed: string[]): boolean {
  return allowed.some((entry) =>
    entry.endsWith('/') ? file.startsWith(entry) : posix.matchesGlob(file, entry),
  );
}

export function judgeSubmission(input: SubmissionInput): SubmissionVerdict {
  const { run, results, deadline } = input;

  // Vale o push recebido no prazo; o pipeline pode terminar depois dele (CHAL-25).
  if (input.pushReceivedAt && input.pushReceivedAt > deadline) return { status: 'IGNORED_LATE' };

  const forbiddenFiles = input.changedFiles.filter((f) => !isAllowed(f, input.allowedFiles));
  if (forbiddenFiles.length > 0) return { status: 'REJECTED_FILES', forbiddenFiles };

  if (!run) {
    // Sem webhook nem run, não há horário confiável para contar o timeout do push.
    if (!input.pushReceivedAt) return { status: 'PENDING_PIPELINE' };
    const elapsed = input.now.getTime() - input.pushReceivedAt.getTime();
    return { status: elapsed >= input.pipelineTimeoutMs ? 'PIPELINE_NOT_FOUND' : 'PENDING_PIPELINE' };
  }
  if (run.path !== GRADE_WORKFLOW_PATH) return { status: 'REJECTED_RUN', reason: 'WRONG_WORKFLOW' };
  if (run.headSha !== input.sha) return { status: 'REJECTED_RUN', reason: 'WRONG_SHA' };
  if (run.event !== 'push') return { status: 'REJECTED_RUN', reason: 'WRONG_EVENT' };
  if (!run.hostedRunner) return { status: 'REJECTED_RUN', reason: 'SELF_HOSTED' };
  if (run.createdAt > deadline) return { status: 'IGNORED_LATE' };
  if (run.status !== 'completed') return { status: 'PENDING_PIPELINE' };
  if (run.conclusion !== 'success' && run.conclusion !== 'failure') {
    return { status: 'REJECTED_RUN', reason: 'NOT_SUCCESSFUL_RUN' };
  }

  if (!results) return { status: 'REJECTED_RUN', reason: 'MISSING_RESULTS' };
  if (results.sha !== input.sha) return { status: 'REJECTED_RUN', reason: 'RESULTS_SHA_MISMATCH' };

  const remaining = new Set(input.expectedTests);
  if (!remaining.size || remaining.size !== input.expectedTests.length ||
      results.tests.length !== remaining.size || !results.tests.every((t) => remaining.delete(t.name))) {
    return { status: 'REJECTED_RUN', reason: 'TEST_SET_MISMATCH' };
  }

  const failedTests = results.tests.filter((t) => !t.passed).map((t) => t.name);
  if (failedTests.length > 0) {
    return { status: 'REJECTED_TESTS', failedTests };
  }
  return { status: 'ACCEPTED' };
}
