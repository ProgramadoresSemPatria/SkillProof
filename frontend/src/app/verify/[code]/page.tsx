import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { CERTIFICATE_CODE_PATTERN, getVerification } from '@/features/verify/get-verification';
import { VerificationView } from '@/features/verify/verification-view';
import { VerifyFrame } from '@/features/verify/verify-frame';

type VerifyPageProps = {
  params: Promise<{ code: string }>;
};

/**
 * Verificação pública, renderizada no servidor e sem login (VER-01). Código fora do
 * formato ou que a API não conhece responde 404 com a tela de não encontrado (VER-04).
 */
export default async function VerifyPage({ params }: VerifyPageProps) {
  const { code } = await params;
  if (!CERTIFICATE_CODE_PATTERN.test(code)) {
    notFound();
  }

  const verification = await getVerification(code, (await headers()).get('accept-language'));
  if (!verification) {
    notFound();
  }

  return (
    <VerifyFrame footer>
      <VerificationView verification={verification} />
    </VerifyFrame>
  );
}
