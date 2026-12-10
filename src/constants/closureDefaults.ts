import type { LotteryId } from '@/core/loteria/types';

/** Ponto de partida do fechamento em cada modalidade (exemplos da spec). */
export const CLOSURE_DEFAULTS: Readonly<
  Record<LotteryId, { poolSize: number; gamesCount: number }>
> = {
  lotofacil: { poolSize: 18, gamesCount: 5 },
  megasena: { poolSize: 10, gamesCount: 5 },
  quina: { poolSize: 8, gamesCount: 5 },
  lotomania: { poolSize: 60, gamesCount: 5 },
};
