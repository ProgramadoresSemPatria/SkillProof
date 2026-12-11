import { useTranslations } from 'next-intl';
import type { Schemas } from '@/lib/api/client';

const TONES: Partial<Record<Schemas['AttemptStatus'], string>> = {
  APPROVED: 'border-pass-border bg-pass-bg text-pass',
  FAILED: 'border-fail-border bg-fail-bg text-fail',
  PAUSED: 'border-warn-border bg-warn-bg text-warn',
};
const DEFAULT_TONE = 'border-transparent bg-purple-tag text-lilac-soft';

export function StatusBadge({ status }: { status: Schemas['AttemptStatus'] }) {
  const t = useTranslations('Admin.status');
  return (
    <span
      className={`inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-caption font-semibold whitespace-nowrap ${TONES[status] ?? DEFAULT_TONE}`}
    >
      {t(status)}
    </span>
  );
}
