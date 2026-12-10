import { formatNumber } from '@/core/loteria/configs';
import type { ClosureResult, LotteryConfig } from '@/core/loteria/types';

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

function numberLines(numbers: readonly string[]): string[] {
  return numbers.length > 20 ? chunk(numbers, 10).map((row) => row.join(' ')) : [numbers.join(' ')];
}

/** Texto do fechamento completo: pool, dezenas fixas (se houver) e todos os jogos. */
export function formatClosure(
  config: LotteryConfig,
  result: ClosureResult,
  fixed: readonly number[] = [],
): string {
  const lines = [
    APP_NAME,
    `${config.name} — Fechamento`,
    `Pool de ${result.pool.length} dezenas · ${result.games.length} ${result.games.length === 1 ? 'jogo' : 'jogos'}`,
  ];
  if (fixed.length > 0) lines.push(`Fixas: ${fixed.map(formatNumber).join(' ')}`);

  result.games.forEach((game, index) => {
    const title = `Jogo ${String(index + 1).padStart(2, '0')}`;
    const numbers = numberLines(game.map(formatNumber));
    lines.push('');
    if (numbers.length === 1) lines.push(`${title}: ${numbers[0]}`);
    else lines.push(`${title}:`, ...numbers);
  });

  lines.push('', 'Jogue com responsabilidade.');
  return lines.join('\n');
}
