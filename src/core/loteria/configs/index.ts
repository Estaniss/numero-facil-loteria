import type { LotteryConfig, LotteryId } from '../types';

export const LOTTERIES: Readonly<Record<LotteryId, LotteryConfig>> = {
  lotofacil: {
    id: 'lotofacil',
    name: 'Lotofácil',
    minNumber: 1,
    maxNumber: 25,
    picksPerGame: 15,
    drawSize: 15,
    prizeTiers: [11, 12, 13, 14, 15],
  },
  megasena: {
    id: 'megasena',
    name: 'Mega-Sena',
    minNumber: 1,
    maxNumber: 60,
    picksPerGame: 6,
    drawSize: 6,
    prizeTiers: [4, 5, 6],
  },
  quina: {
    id: 'quina',
    name: 'Quina',
    minNumber: 1,
    maxNumber: 80,
    picksPerGame: 5,
    drawSize: 5,
    prizeTiers: [2, 3, 4, 5],
  },
  lotomania: {
    id: 'lotomania',
    name: 'Lotomania',
    minNumber: 0,
    maxNumber: 99,
    picksPerGame: 50,
    drawSize: 20,
    prizeTiers: [20, 19, 18, 17, 16, 15, 0],
  },
};

export const LOTTERY_IDS = Object.keys(LOTTERIES) as LotteryId[];

export function getLotteryConfig(id: LotteryId): LotteryConfig {
  return LOTTERIES[id];
}

export function totalNumbers(config: LotteryConfig): number {
  return config.maxNumber - config.minNumber + 1;
}

export function numberRange(config: LotteryConfig): number[] {
  return Array.from({ length: totalNumbers(config) }, (_, i) => config.minNumber + i);
}

/** Lotomania usa 00; as demais usam dois dígitos por consistência visual. */
export function formatNumber(n: number): string {
  return n.toString().padStart(2, '0');
}

/** Teto de jogos por fechamento (protege o desempenho em aparelhos intermediários). */
export const MAX_CLOSURE_GAMES = 100;
