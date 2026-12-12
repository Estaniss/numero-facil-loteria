import type { EventParams } from './types';

import type { LotteryId } from '@/core/loteria/types';

export type TelemetryMode = 'single' | 'closure';

/** Eventos de analytics do app (lista da spec). Nenhum carrega dado pessoal. */
export type TelemetryEvent =
  | { name: 'app_open' }
  | { name: 'lottery_selected'; lottery: LotteryId }
  | {
      name: 'single_game_generated';
      lottery: LotteryId;
      fixedCount: number;
      excludedCount: number;
    }
  | {
      name: 'closure_generated';
      lottery: LotteryId;
      poolSize: number;
      gamesCount: number;
      fixedCount: number;
      excludedCount: number;
      balanceOptimal: boolean;
    }
  | { name: 'game_saved'; lottery: LotteryId; mode: TelemetryMode }
  | { name: 'game_shared'; lottery: LotteryId; mode: TelemetryMode }
  | { name: 'rewarded_ad_completed' };

/** Nome e parâmetros no formato do Firebase (snake_case; booleano vira 1/0). */
export function toLogEvent(event: TelemetryEvent): { name: string; params?: EventParams } {
  switch (event.name) {
    case 'app_open':
    case 'rewarded_ad_completed':
      return { name: event.name };
    case 'lottery_selected':
      return { name: event.name, params: { lottery: event.lottery } };
    case 'single_game_generated':
      return {
        name: event.name,
        params: {
          lottery: event.lottery,
          fixed_count: event.fixedCount,
          excluded_count: event.excludedCount,
        },
      };
    case 'closure_generated':
      return {
        name: event.name,
        params: {
          lottery: event.lottery,
          pool_size: event.poolSize,
          games_count: event.gamesCount,
          fixed_count: event.fixedCount,
          excluded_count: event.excludedCount,
          balance_optimal: event.balanceOptimal ? 1 : 0,
        },
      };
    case 'game_saved':
    case 'game_shared':
      return { name: event.name, params: { lottery: event.lottery, mode: event.mode } };
  }
}
