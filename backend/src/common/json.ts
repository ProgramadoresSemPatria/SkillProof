import type { Prisma } from '@prisma/client';

/** Valor já validado pelo código, no tipo que o Prisma aceita para colunas JSON. */
export const json = (value: unknown) => value as Prisma.InputJsonValue;
