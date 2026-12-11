// Lê `skillproof.config.json`, os valores da sua variante (arquivo protegido).

import { readFileSync } from 'node:fs';

export interface Config {
  seed: string;
  variant: string;
  slotMinutes: number;
  maxDurationMinutes: number;
  openHour: number;
  closeHour: number;
  bufferMinutes: number;
}

let cached: Config | undefined;

export function loadConfig(): Config {
  if (cached) return cached;
  const path = new URL('../skillproof.config.json', import.meta.url);
  const data = JSON.parse(readFileSync(path, 'utf8'));
  cached = {
    seed: data.seed,
    variant: data.variant,
    slotMinutes: data.schedule.slotMinutes,
    maxDurationMinutes: data.schedule.maxDurationMinutes,
    openHour: data.schedule.openHour,
    closeHour: data.schedule.closeHour,
    bufferMinutes: data.schedule.bufferMinutes,
  };
  return cached;
}
