import type { AttemptStatus, Track } from '@prisma/client';

const TRACKS: readonly Track[] = ['AI_ENGINEER', 'FULL_STACK', 'DATA_ENGINEER'];

// Grupos de status do painel (AdminStatusFilter no contrato). IN_PROGRESS reúne os cinco status em andamento.
const STATUS_GROUPS: Record<string, readonly AttemptStatus[]> = {
  IN_PROGRESS: ['THEORY', 'CHALLENGE', 'ANALYZING', 'DEFENSE', 'EVALUATING'],
  PAUSED: ['PAUSED'],
  APPROVED: ['APPROVED'],
  FAILED: ['FAILED'],
};

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

export interface AttemptsFilter {
  tracks: Track[] | undefined;
  statuses: AttemptStatus[] | undefined;
  hasSignals: boolean | undefined;
  page: number;
  pageSize: number;
}

export type FieldError = { field: string; code: 'INVALID_ENUM' | 'INVALID_BOOLEAN' | 'OUT_OF_RANGE' };

export type ParsedAttemptsFilter = { ok: true; value: AttemptsFilter } | { ok: false; fields: FieldError[] };

type RawQuery = Record<string, unknown>;

// `?track=A&track=B` chega como array; `?track=A`, como string.
function asList(raw: unknown): unknown[] | undefined {
  if (raw === undefined) return undefined;
  return Array.isArray(raw) ? raw : [raw];
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

function parseInteger(raw: unknown, fallback: number, min: number, max: number): number | null {
  if (raw === undefined) return fallback;
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return value >= min && value <= max ? value : null;
}

/** ADM-01: valida os parâmetros da lista de tentativas do admin (contrato `listAdminAttempts`). */
export function parseAttemptsFilter(query: RawQuery): ParsedAttemptsFilter {
  const fields: FieldError[] = [];

  let tracks: Track[] | undefined;
  const rawTracks = asList(query.track);
  if (rawTracks) {
    if (rawTracks.every((t): t is Track => TRACKS.includes(t as Track))) tracks = unique(rawTracks);
    else fields.push({ field: 'track', code: 'INVALID_ENUM' });
  }

  let statuses: AttemptStatus[] | undefined;
  const rawStatuses = asList(query.status);
  if (rawStatuses) {
    if (rawStatuses.every((s) => typeof s === 'string' && Object.hasOwn(STATUS_GROUPS, s))) {
      statuses = unique(rawStatuses.flatMap((s) => [...STATUS_GROUPS[s as string]!]));
    } else {
      fields.push({ field: 'status', code: 'INVALID_ENUM' });
    }
  }

  let hasSignals: boolean | undefined;
  if (query.hasSignals !== undefined) {
    if (query.hasSignals === 'true' || query.hasSignals === 'false') hasSignals = query.hasSignals === 'true';
    else fields.push({ field: 'hasSignals', code: 'INVALID_BOOLEAN' });
  }

  const page = parseInteger(query.page, 1, 1, Number.MAX_SAFE_INTEGER);
  if (page === null) fields.push({ field: 'page', code: 'OUT_OF_RANGE' });
  const pageSize = parseInteger(query.pageSize, DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE);
  if (pageSize === null) fields.push({ field: 'pageSize', code: 'OUT_OF_RANGE' });

  if (fields.length > 0 || page === null || pageSize === null) return { ok: false, fields };
  return { ok: true, value: { tracks, statuses, hasSignals, page, pageSize } };
}
