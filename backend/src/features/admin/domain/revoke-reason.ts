const MIN_REASON = 3;
const MAX_REASON = 500;

export type ParsedRevokeReason = { ok: true; reason: string } | { ok: false; fields: [{ field: 'reason'; code: 'INVALID_REASON' }] };

/** ADM-03: o motivo da revogação é obrigatório, de 3 a 500 caracteres depois de tirar os espaços das pontas. */
export function parseRevokeReason(body: unknown): ParsedRevokeReason {
  const raw = typeof body === 'object' && body !== null ? (body as { reason?: unknown }).reason : undefined;
  const reason = typeof raw === 'string' ? raw.trim() : '';
  if (reason.length < MIN_REASON || reason.length > MAX_REASON) {
    return { ok: false, fields: [{ field: 'reason', code: 'INVALID_REASON' }] };
  }
  return { ok: true, reason };
}
