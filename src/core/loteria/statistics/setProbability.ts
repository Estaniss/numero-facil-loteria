import { totalNumbers } from '../configs';
import { LotteryValidationError } from '../errors';
import { defaultRandom } from '../generators/random';
import type {
  LotteryConfig,
  Random,
  SetProbabilityAsyncOptions,
  SetProbabilityOptions,
  SetTierProbability,
  TierRule,
} from '../types';
import { validateNumberList } from '../validators';
import { combFloat, matchesTier, singleGameRuleProbability, tierRule } from './hypergeometric';

const DEFAULT_MAX_EXACT_STATES = 200_000;
const MAX_EXACT_GAMES = 20;
const MAX_KEY_SPACE = Math.pow(2, 40);
const SIMULATION_WORK_BUDGET = 4e6;
const MIN_TRIALS = 3_000;
const MAX_TRIALS = 30_000;
const Z_95 = 1.96;
// Pontos de cessão de controle (a cada bloco de trabalho) no modo assíncrono.
const EXACT_YIELD_EVERY = 4_000;
const SIMULATION_CHUNK_WORK = 2e4;

/** Cada `yield` entrega o progresso da simulação (0 a 1) ou `undefined` no cálculo exato. */
type Steps<T> = Generator<number | undefined, T, undefined>;

interface Tier {
  readonly hits: number;
  readonly rule: TierRule;
}

interface Outcome {
  readonly probabilities: number[];
  readonly margins: number[];
  readonly method: 'exact' | 'simulation';
  readonly trials?: number;
}

function validateGames(config: LotteryConfig, games: readonly (readonly number[])[]): void {
  if (games.length === 0) throw new LotteryValidationError('Informe ao menos um jogo.');
  for (const game of games) {
    const check = validateNumberList(config, game, 'Jogo');
    if (!check.ok) throw new LotteryValidationError(check.message);
    if (game.length !== config.picksPerGame) {
      throw new LotteryValidationError(
        `Cada jogo da ${config.name} deve ter ${config.picksPerGame} dezenas.`,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Cálculo exato
//
// As dezenas são agrupadas em "átomos": dezenas que pertencem exatamente aos mesmos
// jogos. O sorteio escolhe t dezenas de cada átomo (C(tamanho, t) formas); isso soma
// t acertos em todos os jogos do átomo. Percorrendo os átomos acumulamos o vetor de
// acertos por jogo, o que modela a sobreposição entre os jogos sem aproximação.
// ---------------------------------------------------------------------------

interface Atom {
  readonly games: readonly number[];
  readonly size: number;
}

function buildAtoms(config: LotteryConfig, games: readonly (readonly number[])[]): Atom[] {
  const memberships: number[][] = Array.from({ length: totalNumbers(config) }, () => []);
  games.forEach((game, index) => {
    for (const n of game) memberships[n - config.minNumber].push(index);
  });
  const atoms = new Map<string, { games: number[]; size: number }>();
  for (const member of memberships) {
    const key = member.join(',');
    const atom = atoms.get(key);
    if (atom) atom.size += 1;
    else atoms.set(key, { games: member, size: 1 });
  }
  return [...atoms.values()];
}

function* exactProbabilities(
  config: LotteryConfig,
  games: readonly (readonly number[])[],
  tiers: readonly Tier[],
  maxStates: number,
): Steps<number[] | null> {
  const m = games.length;
  const draws = config.drawSize;
  if (m > MAX_EXACT_GAMES) return null;

  const base = Math.min(config.picksPerGame, draws) + 1;
  const pow: number[] = [];
  let space = 1;
  for (let i = 0; i < m; i++) {
    pow.push(space);
    space *= base;
    if (space * (draws + 1) > MAX_KEY_SPACE) return null;
  }

  const atoms = buildAtoms(config, games);
  const remaining: number[] = new Array(atoms.length + 1).fill(0);
  for (let a = atoms.length - 1; a >= 0; a--) remaining[a] = remaining[a + 1] + atoms[a].size;

  let states = new Map<number, number>([[0, 1]]);
  for (let a = 0; a < atoms.length; a++) {
    const atom = atoms[a];
    const stride = atom.games.reduce((sum, g) => sum + pow[g], 0);
    const next = new Map<number, number>();
    let processed = 0;
    for (const [key, weight] of states) {
      processed += 1;
      if (processed % EXACT_YIELD_EVERY === 0) yield undefined;
      const drawn = Math.floor(key / space);
      const hitsPart = key - drawn * space;
      const maxT = Math.min(atom.size, draws - drawn);
      for (let t = 0; t <= maxT; t++) {
        if (drawn + t + remaining[a + 1] < draws) continue; // não consegue completar o sorteio
        const nextKey = (drawn + t) * space + hitsPart + t * stride;
        next.set(nextKey, (next.get(nextKey) ?? 0) + weight * combFloat(atom.size, t));
      }
    }
    states = next;
    if (states.size > maxStates) return null; // inviável: cai para a simulação
  }

  const totals = new Array<number>(tiers.length).fill(0);
  for (const [key, weight] of states) {
    const drawn = Math.floor(key / space);
    if (drawn !== draws) continue;
    const hitsPart = key - drawn * space;
    const hits = pow.map((p) => Math.floor(hitsPart / p) % base);
    tiers.forEach((tier, i) => {
      if (hits.some((h) => matchesTier(h, tier.hits, tier.rule))) totals[i] += weight;
    });
  }
  const all = combFloat(totalNumbers(config), draws);
  return totals.map((t) => Math.min(1, t / all));
}

// ---------------------------------------------------------------------------
// Simulação (Monte Carlo) para conjuntos grandes demais para o cálculo exato.
// Cada jogo vira uma máscara de bits; os acertos são popcount(jogo & sorteio).
// ---------------------------------------------------------------------------

function popcount(value: number): number {
  let x = value - ((value >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}

function wilsonHalfWidth(p: number, trials: number): number {
  const z2 = Z_95 * Z_95;
  return (
    (Z_95 * Math.sqrt((p * (1 - p)) / trials + z2 / (4 * trials * trials))) / (1 + z2 / trials)
  );
}

function* simulateProbabilities(
  config: LotteryConfig,
  games: readonly (readonly number[])[],
  tiers: readonly Tier[],
  trials: number,
  random: Random,
): Steps<number[]> {
  const total = totalNumbers(config);
  const draws = config.drawSize;
  const words = Math.ceil(total / 32);
  const masks = new Uint32Array(games.length * words);
  games.forEach((game, g) => {
    for (const n of game) {
      const index = n - config.minNumber;
      masks[g * words + (index >>> 5)] |= 1 << (index & 31);
    }
  });

  const order = Array.from({ length: total }, (_, i) => i);
  const drawMask = new Uint32Array(words);
  const present = new Uint8Array(Math.min(config.picksPerGame, draws) + 1);
  const successes = new Array<number>(tiers.length).fill(0);
  const chunk = Math.max(25, Math.floor(SIMULATION_CHUNK_WORK / (games.length * words)));

  for (let trial = 0; trial < trials; trial++) {
    if (trial > 0 && trial % chunk === 0) yield trial / trials;
    drawMask.fill(0);
    for (let i = 0; i < draws; i++) {
      const j = Math.min(i + Math.floor(random() * (total - i)), total - 1);
      const swap = order[i];
      order[i] = order[j];
      order[j] = swap;
      drawMask[order[i] >>> 5] |= 1 << (order[i] & 31);
    }
    present.fill(0);
    let maxHits = 0;
    for (let g = 0; g < games.length; g++) {
      let hits = 0;
      for (let w = 0; w < words; w++) hits += popcount(masks[g * words + w] & drawMask[w]);
      present[hits] = 1;
      if (hits > maxHits) maxHits = hits;
    }
    for (let i = 0; i < tiers.length; i++) {
      const tier = tiers[i];
      const hit = tier.rule === 'exactly' ? present[tier.hits] === 1 : maxHits >= tier.hits;
      if (hit) successes[i] += 1;
    }
  }
  return successes.map((s) => s / trials);
}

function defaultTrials(config: LotteryConfig, gamesCount: number): number {
  const words = Math.ceil(totalNumbers(config) / 32);
  const affordable = Math.floor(SIMULATION_WORK_BUDGET / (gamesCount * words));
  return Math.max(MIN_TRIALS, Math.min(MAX_TRIALS, affordable));
}

function* computeSteps(
  config: LotteryConfig,
  games: readonly (readonly number[])[],
  options: SetProbabilityOptions,
): Steps<SetTierProbability[]> {
  validateGames(config, games);
  const tiers: Tier[] = config.prizeTiers.map((hits) => ({ hits, rule: tierRule(hits) }));

  const exact = yield* exactProbabilities(
    config,
    games,
    tiers,
    options.maxExactStates ?? DEFAULT_MAX_EXACT_STATES,
  );

  let outcome: Outcome;
  if (exact) {
    outcome = { probabilities: exact, margins: exact.map(() => 0), method: 'exact' };
  } else {
    const trials = options.trials ?? defaultTrials(config, games.length);
    const probabilities = yield* simulateProbabilities(
      config,
      games,
      tiers,
      trials,
      options.random ?? defaultRandom,
    );
    outcome = {
      probabilities,
      margins: probabilities.map((p) => wilsonHalfWidth(p, trials)),
      method: 'simulation',
      trials,
    };
  }

  return tiers.map((tier, i) => ({
    hits: tier.hits,
    rule: tier.rule,
    probability: outcome.probabilities[i],
    margin: outcome.margins[i],
    method: outcome.method,
    ...(outcome.trials === undefined ? {} : { trials: outcome.trials }),
    upperBound: Math.min(1, games.length * singleGameRuleProbability(config, tier.hits, tier.rule)),
  }));
}

/**
 * Probabilidade de PELO MENOS UM jogo do conjunto cair em cada faixa de premiação,
 * considerando a sobreposição entre os jogos (nunca "probabilidade x quantidade").
 *
 * Regra da faixa: "N acertos ou mais"; na faixa de 0 acertos (Lotomania),
 * "exatamente 0 acertos".
 *
 * Método: cálculo exato quando o espaço de estados é pequeno; caso contrário,
 * simulação Monte Carlo com intervalo de confiança de 95% (`margin`). Em faixas
 * muito raras a simulação pode estimar 0: use `upperBound` (exato) como referência.
 * É matemática pura: não indica que o conjunto aumenta a chance de um jogo ser sorteado.
 *
 * Versão síncrona: bloqueia até terminar. Em interfaces, prefira `setTierProbabilitiesAsync`.
 */
export function setTierProbabilities(
  config: LotteryConfig,
  games: readonly (readonly number[])[],
  options: SetProbabilityOptions = {},
): SetTierProbability[] {
  const steps = computeSteps(config, games, options);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

const defaultYield = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * Mesmo cálculo de `setTierProbabilities`, porém cedendo o controle a cada bloco de trabalho
 * para a interface continuar responsiva. Retorna `null` se `isCancelled` passar a ser true.
 * Com a mesma fonte de aleatoriedade, o resultado é idêntico ao da versão síncrona.
 */
export async function setTierProbabilitiesAsync(
  config: LotteryConfig,
  games: readonly (readonly number[])[],
  options: SetProbabilityAsyncOptions = {},
): Promise<SetTierProbability[] | null> {
  const steps = computeSteps(config, games, options);
  const yieldToUi = options.yieldToUI ?? defaultYield;
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
    if (step.value !== undefined) options.onProgress?.(step.value);
    if (options.isCancelled?.()) return null;
    await yieldToUi();
  }
}
