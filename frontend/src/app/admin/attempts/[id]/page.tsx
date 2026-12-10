import { AdminShell } from '@/components/admin-shell';
import { AttemptDetail } from '@/features/admin/attempt-detail';

type AdminAttemptPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminAttemptPage({ params }: AdminAttemptPageProps) {
  const { id } = await params;
  return (
    <AdminShell>
      <AttemptDetail id={id} />
    </AdminShell>
  );
}
