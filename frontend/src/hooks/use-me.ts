'use client';

import { useCallback, useEffect, useState } from 'react';
import { browserApi } from '@/lib/api/browser';
import type { Schemas } from '@/lib/api/client';

type Me = Schemas['Me'];

export interface UseMeResult {
  /** `null` enquanto carrega ou depois de uma falha. */
  me: Me | null;
  /** A carga falhou: a tela mostra o erro e oferece `reload`. */
  failed: boolean;
  /** Busca `/v1/me` de novo, para o "Tentar de novo". */
  reload: () => Promise<void>;
}

/**
 * Busca `/v1/me` ao montar a tela. O 401 já é tratado pelo cliente da sessão (AUTH-07).
 * Não guarda cache entre telas: a `eligibility` muda logo depois de criar a tentativa.
 */
export function useMe(): UseMeResult {
  const [me, setMe] = useState<Me | null>(null);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    setFailed(false);
    try {
      const { data } = await browserApi().GET('/v1/me');
      if (data) {
        setMe(data);
      } else {
        setFailed(true);
      }
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial dos dados da tela
    void reload();
  }, [reload]);

  return { me, failed, reload };
}
