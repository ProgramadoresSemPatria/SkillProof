import type { Schemas } from '@/lib/api/client';

type Track = Schemas['Track'];
type StatusFilter = Schemas['AdminStatusFilter'];

export const TRACK_FILTERS: readonly Track[] = ['AI_ENGINEER', 'FULL_STACK', 'DATA_ENGINEER'];
export const STATUS_FILTERS: readonly StatusFilter[] = ['IN_PROGRESS', 'PAUSED', 'APPROVED', 'FAILED'];

export interface AttemptFilters {
  track: Track[];
  status: StatusFilter[];
  hasSignals: boolean;
  page: number;
}

interface SearchParamsLike {
  getAll(name: string): string[];
  get(name: string): string | null;
}

function only<T extends string>(values: string[], allowed: readonly T[]): T[] {
  return allowed.filter((value) => values.includes(value));
}

/** Lê os filtros da URL; valores que a API não aceita são descartados em vez de virar 400. */
export function parseFilters(params: SearchParamsLike): AttemptFilters {
  const page = Number(params.get('page'));
  return {
    track: only(params.getAll('track'), TRACK_FILTERS),
    status: only(params.getAll('status'), STATUS_FILTERS),
    hasSignals: params.get('hasSignals') === 'true',
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

/** Escreve os filtros na URL, sem os valores padrão, para o link ser curto e compartilhável. */
export function toSearch(filters: AttemptFilters): string {
  const params = new URLSearchParams();
  filters.track.forEach((value) => params.append('track', value));
  filters.status.forEach((value) => params.append('status', value));
  if (filters.hasSignals) {
    params.set('hasSignals', 'true');
  }
  if (filters.page > 1) {
    params.set('page', String(filters.page));
  }
  return params.toString();
}

/** Parâmetros de `GET /v1/admin/attempts`; filtro vazio fica de fora, a API entende "todos". */
export function toApiQuery(filters: AttemptFilters) {
  return {
    track: filters.track.length > 0 ? filters.track : undefined,
    status: filters.status.length > 0 ? filters.status : undefined,
    hasSignals: filters.hasSignals ? true : undefined,
    page: filters.page,
  };
}
