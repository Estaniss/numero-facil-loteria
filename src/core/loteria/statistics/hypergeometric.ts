import { totalNumbers } from '../configs';
import type { LotteryConfig, TierProbability, TierRule } from '../types';

/** C(n, k) em ponto flutuante (erro relativo ~1e-15; suficiente até C(100, 50)). */
export function combFloat(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  const m = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= m; i++) result = (result * (n - m + i)) / i;
  return result;
}

/**
 * Distribuição hipergeométrica: probabilidade de exatamente `hits` acertos quando o
 * jogador marca `successes` dezenas de `population` e o sorteio tem `draws` dezenas.
 */
export function hypergeometricPmf(
  population: number,
  successes: number,
  draws: number,
  hits: number,
): number {
  return (
    (combFloat(successes, hits) * combFloat(population - successes, draws - hits)) /
    combFloat(population, draws)
  );
}

export function tierRule(hits: number): TierRule {
  return hits === 0 ? 'exactly' : 'atLeast';
}

export function matchesTier(hits: number, tierHits: number, rule: TierRule): boolean {
  return rule === 'exactly' ? hits === tierHits : hits >= tierHits;
}

/** Probabilidade de exatamente `hits` acertos em um jogo da modalidade. */
export function singleGameHitProbability(config: LotteryConfig, hits: number): number {
  return hypergeometricPmf(totalNumbers(config), config.picksPerGame, config.drawSize, hits);
}

/** Probabilidade de um jogo satisfazer a regra da faixa (>= N acertos, ou exatamente 0). */
export function singleGameRuleProbability(
  config: LotteryConfig,
  hits: number,
  rule: TierRule,
): number {
  if (rule === 'exactly') return singleGameHitProbability(config, hits);
  let sum = 0;
  for (let h = hits; h <= Math.min(config.picksPerGame, config.drawSize); h++) {
    sum += singleGameHitProbability(config, h);
  }
  return Math.min(1, sum);
}

/** Tabela de probabilidades de um jogo, uma linha por faixa de premiação. */
export function singleGameTierProbabilities(config: LotteryConfig): TierProbability[] {
  return config.prizeTiers.map((hits) => {
    const probability = singleGameHitProbability(config, hits);
    return { hits, probability, oneIn: 1 / probability };
  });
}

/** Probabilidade de um único jogo cair em alguma faixa de premiação. */
export function anyPrizeProbability(config: LotteryConfig): number {
  return config.prizeTiers.reduce((sum, hits) => sum + singleGameHitProbability(config, hits), 0);
}

/**
 * Quantidade esperada de jogos premiados em um conjunto de `gamesCount` jogos.
 * Exato: a esperança é linear, então a sobreposição entre jogos não altera o valor.
 */
export function expectedPrizedGames(config: LotteryConfig, gamesCount: number): number {
  return gamesCount * anyPrizeProbability(config);
}
