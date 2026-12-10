import { NotFoundCard } from '@/features/verify/not-found-card';
import { VerifyFrame } from '@/features/verify/verify-frame';

/** Tela de "Certificado não encontrado" (estado 24), servida com HTTP 404 (VER-04). */
export default function VerifyNotFound() {
  return (
    <VerifyFrame>
      <NotFoundCard />
    </VerifyFrame>
  );
}
