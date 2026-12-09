import { numberRange } from '../configs';
import { combinationsCount } from '../statistics/combinatorics';
import type {
  ClosureBalance,
  ClosureOptions,
  ClosureResult,
  LotteryConfig,
  Random,
} from '../types';
import { validateClosureOptions } from '../validators';
import { defaultRandom } from './random';
import { sampleDistinct } from './sampling';
import { LotteryValidationError } from '../errors';

const GREEDY_ATTEMPTS = 20;
const STRICT_RESTARTS = 60;
const ENUMERATION_LIMIT = 5000;
const REJECTION_ATTEMPTS = 1000;

const gameKey = (game: readonly number[]): string => game.join(',');
const byNumber = (a: number, b: number): number => a - b;

function enumerateCombinations<T>(items: readonly T[], k: number): T[][] {
  const out: T[][] = [];
  const current: T[] = [];
  const walk = (start: number): void => {
    if (current.length === k) {
      out.push([...current]);
      return;
    }
    for (let i = start; i <= items.length - (k - current.length); i++) {
      current.push(items[i]);
      walk(i + 1);
      current.pop();
    }
  };
  walk(0);
  return out;
}

/** Escolhe as `r` dezenas menos usadas até agora; empates são decididos ao acaso. */
function pickLeastUsed(
  variables: readonly number[],
  counts: ReadonlyMap<number, number>,
  r: number,
  random: Random,
): number[] {
  return variables
    .map((n) => ({ n, count: counts.get(n) ?? 0, tie: random() }))
    .sort((a, b) => a.count - b.count || a.tie - b.tie)
    .slice(0, r)
    .map((item) => item.n)
    .sort(byNumber);
}

/** Entre as combinações ainda não usadas, a de menor soma de frequências. */
function pickBestUnused(
  variables: readonly number[],
  counts: ReadonlyMap<number, number>,
  r: number,
  used: ReadonlySet<string>,
  random: Random,
): number[] | null {
  let best: number[] | null = null;
  let bestCost = Infinity;
  let ties = 0;
  for (const combo of enumerateCombinations([...variables].sort(byNumber), r)) {
    if (used.has(gameKey(combo))) continue;
    const cost = combo.reduce((sum, n) => sum + (counts.get(n) ?? 0), 0);
    if (cost < bestCost) {
      best = combo;
      bestCost = cost;
      ties = 1;
    } else if (cost === bestCost) {
      ties += 1;
      if (random() < 1 / ties) best = combo;
    }
  }
  return best;
}

function nextGame(
  variables: readonly number[],
  counts: ReadonlyMap<number, number>,
  r: number,
  used: ReadonlySet<string>,
  random: Random,
  strict: boolean,
): number[] | null {
  for (let attempt = 0; attempt < GREEDY_ATTEMPTS; attempt++) {
    const candidate = pickLeastUsed(variables, counts, r, random);
    if (!used.has(gameKey(candidate))) return candidate;
  }
  if (strict) return null;
  if (combinationsCount(variables.length, r) <= ENUMERATION_LIMIT) {
    const best = pickBestUnused(variables, counts, r, used, random);
    if (best) return best;
  }
  for (let attempt = 0; attempt < REJECTION_ATTEMPTS; attempt++) {
    const candidate = sampleDistinct(variables, r, random).sort(byNumber);
    if (!used.has(gameKey(candidate))) return candidate;
  }
  throw new Error('Não foi possível gerar combinações distintas para essa configuração.');
}

function computeBalance(
  variables: readonly number[],
  counts: ReadonlyMap<number, number>,
  slots: number,
): ClosureBalance {
  const values = variables.map((n) => counts.get(n) ?? 0);
  const minCount = Math.min(...values);
  const maxCount = Math.max(...values);
  const spread = maxCount - minCount;
  const idealSpread = slots % variables.length === 0 ? 0 : 1;
  const average = Math.max(1, Math.ceil(slots / variables.length));
  const score = Math.max(0, Math.min(1, 1 - (spread - idealSpread) / average));
  return {
    minCount,
    maxCount,
    spread,
    idealSpread,
    isOptimal: spread <= idealSpread,
    score,
    coversAllPool: slots >= variables.length,
  };
}

/**
 * Fechamento balanceado.
 *
 * Pool = dezenas fixas + dezenas sorteadas entre as permitidas. Cada jogo contém
 * todas as fixas e completa com as dezenas variáveis menos usadas até o momento
 * (empates ao acaso), o que mantém a diferença de frequência em no máximo 1.
 * Combinações repetidas são evitadas; só se desvia do critério de equilíbrio
 * quando a única opção equilibrada já foi usada.
 *
 * Lança LotteryValidationError se a configuração for inválida.
 * Não garante premiação: é apenas uma distribuição organizada de dezenas.
 */
export function generateClosure(
  config: LotteryConfig,
  options: ClosureOptions,
  random: Random = defaultRandom,
): ClosureResult {
  const validation = validateClosureOptions(config, options);
  if (!validation.ok) throw new LotteryValidationError(validation.message);

  const fixed = options.fixed ?? [];
  const blocked = new Set<number>([...fixed, ...(options.excluded ?? [])]);
  const candidates = numberRange(config).filter((n) => !blocked.has(n));
  const variables = sampleDistinct(candidates, options.poolSize - fixed.length, random).sort(
    byNumber,
  );
  const perGame = config.picksPerGame - fixed.length;

  const build = (strict: boolean) => {
    const counts = new Map<number, number>();
    const used = new Set<string>();
    const picks: number[][] = [];
    for (let g = 0; g < options.gamesCount; g++) {
      const picked = nextGame(variables, counts, perGame, used, random, strict);
      if (!picked) return null;
      for (const n of picked) counts.set(n, (counts.get(n) ?? 0) + 1);
      used.add(gameKey(picked));
      picks.push(picked);
    }
    return { counts, picks };
  };

  // 1) Gulosa pura, reiniciando com outros desempates se um jogo repetir.
  // 2) Se nenhuma tentativa escapar de repetições, aceita o desvio mínimo.
  let built = null as ReturnType<typeof build>;
  for (let restart = 0; restart < STRICT_RESTARTS && !built; restart++) built = build(true);
  built ??= build(false);
  if (!built)
    throw new Error('Não foi possível gerar combinações distintas para essa configuração.');
  const { counts, picks } = built;
  const games = picks.map((picked) => [...fixed, ...picked].sort(byNumber));

  const pool = [...fixed, ...variables].sort(byNumber);
  const fixedSet = new Set(fixed);
  const frequencies = pool.map((n) => ({
    number: n,
    count: fixedSet.has(n) ? options.gamesCount : (counts.get(n) ?? 0),
  }));

  return {
    pool,
    games,
    frequencies,
    balance: computeBalance(variables, counts, perGame * options.gamesCount),
  };
}
