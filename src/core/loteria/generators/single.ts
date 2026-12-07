import { numberRange } from '../configs';
import type { LotteryConfig, Random, SingleGameOptions } from '../types';
import { validateSingleGameOptions } from '../validators';
import { defaultRandom } from './random';

export class LotteryValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LotteryValidationError';
  }
}

/**
 * Gera um jogo avulso: dezenas fixas + sorteio uniforme (Fisher-Yates parcial)
 * entre as demais dezenas permitidas. Retorna a lista ordenada.
 * Lança LotteryValidationError se as opções forem inválidas.
 */
export function generateSingleGame(
  config: LotteryConfig,
  options: SingleGameOptions = {},
  random: Random = defaultRandom,
): number[] {
  const validation = validateSingleGameOptions(config, options);
  if (!validation.ok) throw new LotteryValidationError(validation.message);

  const fixed = options.fixed ?? [];
  const blocked = new Set<number>([...fixed, ...(options.excluded ?? [])]);
  const pool = numberRange(config).filter((n) => !blocked.has(n));
  const needed = config.picksPerGame - fixed.length;

  for (let i = 0; i < needed; i++) {
    const j = Math.min(i + Math.floor(random() * (pool.length - i)), pool.length - 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return [...fixed, ...pool.slice(0, needed)].sort((a, b) => a - b);
}
