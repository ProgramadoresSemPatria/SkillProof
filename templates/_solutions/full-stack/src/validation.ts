// Solução de referência da etapa 1 (fora do template publicado).

import type { Config } from './config.ts';
import { ApiError } from './errors.ts';
import type { ReservationInput } from './types.ts';

function invalid(field: string): ApiError {
  return new ApiError(400, 'VALIDATION_ERROR', { field });
}

function text(body: Record<string, unknown>, field: string): string {
  const value = body[field];
  if (typeof value !== 'string' || value.trim() === '') throw invalid(field);
  return value;
}

function date(body: Record<string, unknown>, field: string): Date {
  const value = body[field];
  if (typeof value !== 'string') throw invalid(field);
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) throw invalid(field);
  return parsed;
}

function minuteOfDay(value: Date): number {
  return value.getUTCHours() * 60 + value.getUTCMinutes();
}

function onSlot(value: Date, slotMinutes: number): boolean {
  return value.getUTCSeconds() === 0 && value.getUTCMilliseconds() === 0 && minuteOfDay(value) % slotMinutes === 0;
}

function sameUtcDay(a: Date, b: Date): boolean {
  return a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);
}

export function validateReservation(body: unknown, config: Config): ReservationInput {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw invalid('body');
  const fields = body as Record<string, unknown>;

  const roomId = text(fields, 'roomId');
  const guest = text(fields, 'guest');
  const start = date(fields, 'start');
  const end = date(fields, 'end');

  if (end.getTime() <= start.getTime()) throw invalid('end');
  if (!onSlot(start, config.slotMinutes)) throw invalid('start');
  if (!onSlot(end, config.slotMinutes)) throw invalid('end');
  if ((end.getTime() - start.getTime()) / 60_000 > config.maxDurationMinutes) throw invalid('end');
  if (minuteOfDay(start) < config.openHour * 60) throw invalid('start');
  const endMinute = sameUtcDay(start, end) ? minuteOfDay(end) : 24 * 60;
  if (endMinute > config.closeHour * 60) throw invalid('end');

  return { roomId, guest, start, end };
}
