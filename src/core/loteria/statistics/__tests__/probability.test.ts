import {
  anyPrizeProbability,
  expectedPrizedGames,
  hypergeometricPmf,
  setTierProbabilities,
  setTierProbabilitiesAsync,
  singleGameTierProbabilities,
} from '..';
import { LOTTERIES, LOTTERY_IDS } from '../../configs';
import { LotteryValidationError } from '../../errors';
import { createSeededRandom, generateClosure } from '../../generators';
import type { LotteryConfig } from '../../types';

// ---- referência independente, com inteiros exatos (BigInt) ----
const big = (n: number) => BigInt(n);
function bigComb(n: number, k: number): bigint {
  if (k < 0 || k > n) return big(0);
  let result = big(1);
  for (let i = 1; i <= k; i++) result = (result * big(n - k + i)) / big(i);
  return result;
}
const SCALE = BigInt('1' + '0'.repeat(40));
function referencePmf(N: number, K: number, n: number, k: number): number {
  const numerator = bigComb(K, k) * bigComb(N - K, n - k);
  return Number((numerator * SCALE) / bigComb(N, n)) / 1e40;
}

describe('distribuição hipergeométrica (um jogo)', () => {
  it.each(LOTTERY_IDS)('%s: confere com a referência exata para todo k', (id) => {
    const c = LOTTERIES[id];
    const N = c.maxNumber - c.minNumber + 1;
    let sum = 0;
    for (let k = 0; k <= Math.min(c.picksPerGame, c.drawSize); k++) {
      const expected = referencePmf(N, c.picksPerGame, c.drawSize, k);
      const got = hypergeometricPmf(N, c.picksPerGame, c.drawSize, k);
      expect(Math.abs(got - expected)).toBeLessThanOrEqual(expected * 1e-9 + 1e-18);
      sum += got;
    }
    expect(sum).toBeCloseTo(1, 12);
  });

  it('reproduz as chances oficiais das faixas principais', () => {
    // A Caixa divulga "1 em X" truncado (ex.: Lotomania 20 pontos = 11.372.635,885...).
    const oneIn = (id: keyof typeof LOTTERIES, hits: number) =>
      Math.floor(singleGameTierProbabilities(LOTTERIES[id]).find((t) => t.hits === hits)!.oneIn);
    expect(oneIn('lotofacil', 15)).toBe(3268760);
    expect(oneIn('lotofacil', 11)).toBe(11);
    expect(oneIn('megasena', 6)).toBe(50063860);
    expect(oneIn('megasena', 4)).toBe(2332);
    expect(oneIn('quina', 5)).toBe(24040016);
    expect(oneIn('lotomania', 20)).toBe(11372635);
    expect(oneIn('lotomania', 0)).toBe(11372635);
  });

  it('lista as faixas de cada modalidade na ordem da configuração', () => {
    for (const id of LOTTERY_IDS) {
      const rows = singleGameTierProbabilities(LOTTERIES[id]);
      expect(rows.map((r) => r.hits)).toEqual([...LOTTERIES[id].prizeTiers]);
      expect(rows.every((r) => r.probability > 0 && r.probability < 1)).toBe(true);
    }
  });
});

// Loteria pequena, para comparar com enumeração completa de sorteios.
const tiny: LotteryConfig = {
  ...LOTTERIES.quina,
  minNumber: 1,
  maxNumber: 10,
  picksPerGame: 3,
  drawSize: 3,
  prizeTiers: [2, 3, 0],
};

function bruteForce(config: LotteryConfig, games: number[][]) {
  const draws: number[][] = [];
  for (let a = 1; a <= 10; a++)
    for (let b = a + 1; b <= 10; b++) for (let c = b + 1; c <= 10; c++) draws.push([a, b, c]);
  const counts = config.prizeTiers.map(() => 0);
  let prized = 0;
  for (const d of draws) {
    const hits = games.map((g) => g.filter((n) => d.includes(n)).length);
    config.prizeTiers.forEach((tier, i) => {
      const ok = tier === 0 ? hits.some((h) => h === 0) : hits.some((h) => h >= tier);
      if (ok) counts[i] += 1;
    });
    prized += hits.filter((h) => config.prizeTiers.includes(h)).length;
  }
  return {
    probabilities: counts.map((c) => c / draws.length),
    expectedPrized: prized / draws.length,
  };
}

describe('probabilidade do conjunto', () => {
  const games = [
    [1, 2, 3],
    [1, 2, 4],
    [2, 3, 4],
    [5, 6, 7],
  ];

  it('cálculo exato bate com a enumeração de todos os sorteios (com sobreposição)', () => {
    const truth = bruteForce(tiny, games);
    const result = setTierProbabilities(tiny, games);
    result.forEach((r, i) => {
      expect(r.method).toBe('exact');
      expect(r.margin).toBe(0);
      expect(r.probability).toBeCloseTo(truth.probabilities[i], 12);
    });
  });

  it('simulação forçada concorda com o valor exato dentro do intervalo de confiança', () => {
    const truth = bruteForce(tiny, games);
    const result = setTierProbabilities(tiny, games, {
      maxExactStates: 1,
      trials: 100_000,
      random: createSeededRandom(2024),
    });
    result.forEach((r, i) => {
      expect(r.method).toBe('simulation');
      expect(r.trials).toBe(100_000);
      expect(Math.abs(r.probability - truth.probabilities[i])).toBeLessThanOrEqual(3 * r.margin);
    });
  });

  it('quantidade esperada de jogos premiados é m x p, mesmo com sobreposição', () => {
    const truth = bruteForce(tiny, games);
    expect(expectedPrizedGames(tiny, games.length)).toBeCloseTo(truth.expectedPrized, 12);
    expect(anyPrizeProbability(LOTTERIES.lotofacil)).toBeGreaterThan(0);
    expect(expectedPrizedGames(LOTTERIES.lotofacil, 5)).toBeCloseTo(
      5 * anyPrizeProbability(LOTTERIES.lotofacil),
      12,
    );
  });

  it('jogos idênticos não aumentam a probabilidade do conjunto', () => {
    const one = setTierProbabilities(tiny, [[1, 2, 3]]);
    const three = setTierProbabilities(tiny, [
      [1, 2, 3],
      [1, 2, 3],
      [1, 2, 3],
    ]);
    one.forEach((r, i) => expect(three[i].probability).toBeCloseTo(r.probability, 12));
  });

  it('Mega-Sena pool 10 / 5 jogos: exato e confere com simulação', () => {
    const closure = generateClosure(
      LOTTERIES.megasena,
      { poolSize: 10, gamesCount: 5 },
      createSeededRandom(11),
    );
    const exact = setTierProbabilities(LOTTERIES.megasena, closure.games);
    const sim = setTierProbabilities(LOTTERIES.megasena, closure.games, {
      maxExactStates: 1,
      trials: 100_000,
      random: createSeededRandom(5),
    });
    expect(exact.every((r) => r.method === 'exact')).toBe(true);
    exact.forEach((r, i) => {
      expect(r.probability).toBeLessThanOrEqual(r.upperBound + 1e-15);
      expect(Math.abs(r.probability - sim[i].probability)).toBeLessThanOrEqual(3 * sim[i].margin);
    });
  });

  it('Lotofácil pool 18 / 5 jogos: sobreposição reduz a chance frente a m x p', () => {
    const closure = generateClosure(
      LOTTERIES.lotofacil,
      { poolSize: 18, gamesCount: 5 },
      createSeededRandom(21),
    );
    const result = setTierProbabilities(LOTTERIES.lotofacil, closure.games, {
      random: createSeededRandom(3),
    });
    const atLeast11 = result.find((r) => r.hits === 11)!;
    expect(atLeast11.probability).toBeLessThan(atLeast11.upperBound);
    // Monotonia: exigir mais acertos nunca aumenta a chance.
    for (let i = 1; i < result.length; i++) {
      expect(result[i].probability).toBeLessThanOrEqual(result[i - 1].probability + 1e-12);
    }
  });

  it('Lotomania: usa a faixa "exatamente 0" e resultados coerentes', () => {
    const closure = generateClosure(
      LOTTERIES.lotomania,
      { poolSize: 60, gamesCount: 5 },
      createSeededRandom(8),
    );
    const t = Date.now();
    const result = setTierProbabilities(LOTTERIES.lotomania, closure.games, {
      random: createSeededRandom(9),
    });
    expect(Date.now() - t).toBeLessThan(3000);
    const zero = result.find((r) => r.hits === 0)!;
    expect(zero.rule).toBe('exactly');
    expect(result.find((r) => r.hits === 15)!.rule).toBe('atLeast');
    expect(result.every((r) => r.probability >= 0 && r.probability <= 1)).toBe(true);
  });

  it('valida os jogos informados', () => {
    const c = LOTTERIES.megasena;
    expect(() => setTierProbabilities(c, [])).toThrow(LotteryValidationError);
    expect(() => setTierProbabilities(c, [[1, 2, 3]])).toThrow(/6 dezenas/);
    expect(() => setTierProbabilities(c, [[1, 2, 3, 4, 5, 61]])).toThrow(/fora do intervalo/);
    expect(() => setTierProbabilities(c, [[1, 1, 3, 4, 5, 6]])).toThrow(/repetida/);
  });
});

describe('setTierProbabilitiesAsync', () => {
  const noYield = () => Promise.resolve();

  it('dá o mesmo resultado da versão síncrona (exato)', async () => {
    const closure = generateClosure(
      LOTTERIES.megasena,
      { poolSize: 10, gamesCount: 5 },
      createSeededRandom(11),
    );
    const sync = setTierProbabilities(LOTTERIES.megasena, closure.games);
    const async = await setTierProbabilitiesAsync(LOTTERIES.megasena, closure.games, {
      yieldToUI: noYield,
    });
    expect(async).toEqual(sync);
  });

  it('dá o mesmo resultado da versão síncrona (simulação), cede a vez e reporta progresso', async () => {
    const closure = generateClosure(
      LOTTERIES.lotomania,
      { poolSize: 60, gamesCount: 5 },
      createSeededRandom(8),
    );
    const sync = setTierProbabilities(LOTTERIES.lotomania, closure.games, {
      random: createSeededRandom(9),
    });
    const yieldToUI = jest.fn(noYield);
    const progress: number[] = [];
    const async = await setTierProbabilitiesAsync(LOTTERIES.lotomania, closure.games, {
      random: createSeededRandom(9),
      yieldToUI,
      onProgress: (f) => progress.push(f),
    });
    expect(async).toEqual(sync);
    expect(yieldToUI.mock.calls.length).toBeGreaterThan(5); // não roda tudo de uma vez
    expect(progress.length).toBeGreaterThan(5);
    expect(progress.every((f, i) => f > 0 && f < 1 && (i === 0 || f > progress[i - 1]))).toBe(true);
  });

  it('interrompe quando cancelado e devolve null', async () => {
    const closure = generateClosure(
      LOTTERIES.lotomania,
      { poolSize: 60, gamesCount: 5 },
      createSeededRandom(8),
    );
    let calls = 0;
    const result = await setTierProbabilitiesAsync(LOTTERIES.lotomania, closure.games, {
      yieldToUI: noYield,
      isCancelled: () => ++calls > 2,
    });
    expect(result).toBeNull();
    expect(calls).toBe(3);
  });

  it('rejeita jogos inválidos', async () => {
    await expect(setTierProbabilitiesAsync(LOTTERIES.megasena, [[1, 2, 3]])).rejects.toThrow(
      LotteryValidationError,
    );
  });
});
