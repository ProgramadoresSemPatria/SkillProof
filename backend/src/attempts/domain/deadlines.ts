export interface Deadline {
  name: string;
  at: Date;
}

export interface FrozenDeadline {
  name: string;
  remainingMs: number;
}

export function freezeDeadlines(deadlines: Deadline[], pausedAt: Date): FrozenDeadline[] {
  return deadlines.map(({ name, at }) => ({
    name,
    remainingMs: Math.max(0, at.getTime() - pausedAt.getTime()),
  }));
}

export function resumeDeadlines(frozen: FrozenDeadline[], resumedAt: Date): Deadline[] {
  return frozen.map(({ name, remainingMs }) => ({
    name,
    at: new Date(resumedAt.getTime() + remainingMs),
  }));
}
