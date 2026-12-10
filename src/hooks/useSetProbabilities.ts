import { useCallback, useEffect, useState } from 'react';

import { setTierProbabilitiesAsync } from '@/core/loteria/statistics';
import type { LotteryConfig, SetTierProbability } from '@/core/loteria/types';

export type SetProbabilitiesState =
  | { status: 'loading'; progress: number | null }
  | { status: 'done'; rows: SetTierProbability[] }
  | { status: 'error' };

/**
 * Calcula as chances do conjunto sem travar a tela: o cálculo cede a vez a cada bloco,
 * é cancelado ao desmontar/trocar os jogos e pode ser repetido em caso de erro.
 */
export function useSetProbabilities(lottery: LotteryConfig, games: readonly (readonly number[])[]) {
  const [state, setState] = useState<SetProbabilitiesState>({ status: 'loading', progress: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading', progress: null });
    setTierProbabilitiesAsync(lottery, games, {
      isCancelled: () => cancelled,
      onProgress: (progress) => {
        if (!cancelled) setState({ status: 'loading', progress });
      },
    })
      .then((rows) => {
        if (!cancelled && rows) setState({ status: 'done', rows });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [lottery, games, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return { state, retry };
}
