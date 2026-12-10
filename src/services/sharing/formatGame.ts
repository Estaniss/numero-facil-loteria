import { formatNumber } from '@/core/loteria/configs';
import type { LotteryConfig } from '@/core/loteria/types';

export const APP_NAME = 'Número Fácil Loteria';

function chunk<T>(items: readonly T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size));
  return rows;
}

/** Texto de um jogo avulso para copiar/compartilhar. Jogos longos (Lotomania) quebram em linhas de 10. */
export function formatSingleGame(config: LotteryConfig, game: readonly number[]): string {
  const numbers = game.map(formatNumber);
  const lines =
    numbers.length > 20 ? chunk(numbers, 10).map((row) => row.join(' ')) : [numbers.join(' ')];
  return [APP_NAME, `${config.name} — Jogo avulso`, '', ...lines].join('\n');
}
