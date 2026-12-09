import { LotteryValidationError, createSeededRandom, generateClosure } from '..';
import { LOTTERIES, MAX_CLOSURE_GAMES } from '../../configs';
import type { ClosureOptions, ClosureResult, LotteryConfig } from '../../types';
import { validateClosureOptions } from '../../validators';

function expectValidClosure(config: LotteryConfig, options: ClosureOptions, r: ClosureResult) {
  const pool = new Set(r.pool);
  expect(r.pool).toHaveLength(options.poolSize);
  expect(pool.size).toBe(options.poolSize);
  expect(r.games).toHaveLength(options.gamesCount);
  const keys = new Set<string>();
  for (const game of r.games) {
    expect(game).toHaveLength(config.picksPerGame);
    expect(new Set(game).size).toBe(config.picksPerGame);
    expect([...game].sort((a, b) => a - b)).toEqual(game);
    expect(game.every((n) => pool.has(n))).toBe(true);
    for (const f of options.fixed ?? []) expect(game).toContain(f);
    keys.add(game.join(','));
  }
  expect(keys.size).toBe(options.gamesCount);
  for (const e of options.excluded ?? []) expect(pool.has(e)).toBe(false);
  for (const { number, count } of r.frequencies) {
    expect(count).toBe(r.games.filter((g) => g.includes(number)).length);
  }
}

describe('generateClosure — exemplos da spec', () => {
  const cases: [string, LotteryConfig, number, number][] = [
    ['Lotofácil 18 dezenas, 5 jogos', LOTTERIES.lotofacil, 18, 5],
    ['Mega-Sena 10 dezenas, 5 jogos', LOTTERIES.megasena, 10, 5],
    ['Quina 8 dezenas, 5 jogos', LOTTERIES.quina, 8, 5],
    ['Lotomania 60 dezenas, 5 jogos', LOTTERIES.lotomania, 60, 5],
    ['Lotomania 100 dezenas, 10 jogos', LOTTERIES.lotomania, 100, 10],
  ];

  it.each(cases)(
    '%s: válido, sem repetição e equilíbrio ótimo',
    (_n, config, poolSize, gamesCount) => {
      for (let seed = 1; seed <= 30; seed++) {
        const options = { poolSize, gamesCount };
        const r = generateClosure(config, options, createSeededRandom(seed));
        expectValidClosure(config, options, r);
        expect(r.balance.isOptimal).toBe(true);
        expect(r.balance.score).toBe(1);
      }
    },
  );

  it('Mega-Sena 10 dezenas / 5 jogos: todas as dezenas aparecem exatamente 3 vezes', () => {
    const r = generateClosure(
      LOTTERIES.megasena,
      { poolSize: 10, gamesCount: 5 },
      createSeededRandom(9),
    );
    expect(r.frequencies.every((f) => f.count === 3)).toBe(true);
    expect(r.balance.spread).toBe(0);
    expect(r.balance.idealSpread).toBe(0);
  });
});

describe('generateClosure — fixas e excluídas', () => {
  it('mantém fixas em todos os jogos e nunca usa excluídas', () => {
    const config = LOTTERIES.lotofacil;
    const options = { poolSize: 20, gamesCount: 8, fixed: [1, 2, 3], excluded: [24, 25] };
    for (let seed = 1; seed <= 30; seed++) {
      const r = generateClosure(config, options, createSeededRandom(seed));
      expectValidClosure(config, options, r);
      expect(r.balance.isOptimal).toBe(true);
      expect(
        r.frequencies.filter((f) => [1, 2, 3].includes(f.number)).every((f) => f.count === 8),
      ).toBe(true);
    }
  });

  it('funciona com a dezena 00 na Lotomania', () => {
    const options = { poolSize: 55, gamesCount: 4, fixed: [0] };
    const r = generateClosure(LOTTERIES.lotomania, options, createSeededRandom(5));
    expectValidClosure(LOTTERIES.lotomania, options, r);
    expect(r.pool[0]).toBe(0);
  });
});

describe('generateClosure — sem combinações repetidas', () => {
  it('esgota todas as combinações possíveis (Mega, pool 7, 7 jogos)', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const options = { poolSize: 7, gamesCount: 7 };
      const r = generateClosure(LOTTERIES.megasena, options, createSeededRandom(seed));
      expectValidClosure(LOTTERIES.megasena, options, r);
      expect(r.balance.spread).toBe(0); // todas as combinações => simetria perfeita
    }
  });

  it('esgota combinações com fixas (Quina, 2 fixas, pool 7 => C(5,3)=10)', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const options = { poolSize: 7, gamesCount: 10, fixed: [10, 20] };
      const r = generateClosure(LOTTERIES.quina, options, createSeededRandom(seed));
      expectValidClosure(LOTTERIES.quina, options, r);
    }
  });

  it('pool igual ao tamanho do jogo gera um único jogo', () => {
    const r = generateClosure(
      LOTTERIES.quina,
      { poolSize: 5, gamesCount: 1 },
      createSeededRandom(1),
    );
    expect(r.games).toHaveLength(1);
    expect(r.games[0]).toEqual([...r.pool]);
  });
});

describe('generateClosure — equilíbrio e cobertura', () => {
  it('mantém spread <= 1 em muitas configurações aleatórias', () => {
    const rnd = createSeededRandom(123);
    const ids = ['lotofacil', 'megasena', 'quina'] as const;
    for (let i = 0; i < 150; i++) {
      const config = LOTTERIES[ids[i % 3]];
      const poolSize = config.picksPerGame + 1 + Math.floor(rnd() * 8);
      const gamesCount = 1 + Math.floor(rnd() * 12);
      const options = { poolSize, gamesCount };
      if (validateClosureOptions(config, options).ok) {
        const r = generateClosure(config, options, createSeededRandom(i + 1));
        expectValidClosure(config, options, r);
        expect(r.balance.spread).toBeLessThanOrEqual(1);
      }
    }
  });

  it('sinaliza quando o pool não cabe nos jogos (dezenas esquecidas inevitáveis)', () => {
    const r = generateClosure(
      LOTTERIES.lotofacil,
      { poolSize: 25, gamesCount: 1 },
      createSeededRandom(1),
    );
    expect(r.balance.coversAllPool).toBe(false);
    const ok = generateClosure(
      LOTTERIES.lotofacil,
      { poolSize: 18, gamesCount: 2 },
      createSeededRandom(1),
    );
    expect(ok.balance.coversAllPool).toBe(true);
    expect(ok.frequencies.every((f) => f.count >= 1)).toBe(true);
  });

  it('é determinístico com a mesma semente', () => {
    const options = { poolSize: 18, gamesCount: 5, fixed: [7] };
    expect(generateClosure(LOTTERIES.lotofacil, options, createSeededRandom(77))).toEqual(
      generateClosure(LOTTERIES.lotofacil, options, createSeededRandom(77)),
    );
  });

  it('suporta o teto de jogos em pool grande sem travar', () => {
    const t = Date.now();
    const options = { poolSize: 80, gamesCount: MAX_CLOSURE_GAMES };
    const r = generateClosure(LOTTERIES.lotomania, options, createSeededRandom(3));
    expectValidClosure(LOTTERIES.lotomania, options, r);
    expect(Date.now() - t).toBeLessThan(2000);
  });
});

describe('validateClosureOptions', () => {
  const code = (config: LotteryConfig, o: ClosureOptions) => {
    const r = validateClosureOptions(config, o);
    return r.ok ? 'OK' : r.code;
  };
  const lf = LOTTERIES.lotofacil;

  it('aceita configurações válidas', () => {
    expect(code(lf, { poolSize: 18, gamesCount: 5 })).toBe('OK');
    expect(code(LOTTERIES.megasena, { poolSize: 10, gamesCount: 5, fixed: [1, 2] })).toBe('OK');
  });

  it('rejeita configurações impossíveis com o código certo', () => {
    expect(code(lf, { poolSize: 14, gamesCount: 1 })).toBe('INVALID_POOL_SIZE');
    expect(code(lf, { poolSize: 26, gamesCount: 1 })).toBe('INVALID_POOL_SIZE');
    expect(code(lf, { poolSize: 20, gamesCount: 1, excluded: [1, 2, 3, 4, 5, 6] })).toBe(
      'INVALID_POOL_SIZE',
    );
    expect(code(lf, { poolSize: 18.5, gamesCount: 1 })).toBe('INVALID_POOL_SIZE');
    expect(code(lf, { poolSize: 18, gamesCount: 0 })).toBe('INVALID_GAMES_COUNT');
    expect(code(lf, { poolSize: 18, gamesCount: MAX_CLOSURE_GAMES + 1 })).toBe(
      'INVALID_GAMES_COUNT',
    );
    expect(code(LOTTERIES.megasena, { poolSize: 7, gamesCount: 8 })).toBe('TOO_MANY_GAMES');
    expect(code(LOTTERIES.megasena, { poolSize: 6, gamesCount: 2 })).toBe('TOO_MANY_GAMES');
    expect(code(LOTTERIES.quina, { poolSize: 8, gamesCount: 1, fixed: [1, 2, 3, 4, 5] })).toBe(
      'TOO_MANY_FIXED',
    );
    expect(code(lf, { poolSize: 18, gamesCount: 1, fixed: [1], excluded: [1] })).toBe(
      'FIXED_EXCLUDED_CONFLICT',
    );
    expect(code(lf, { poolSize: 18, gamesCount: 1, fixed: [99] })).toBe('OUT_OF_RANGE');
  });

  it('generateClosure lança erro claro', () => {
    expect(() => generateClosure(lf, { poolSize: 10, gamesCount: 1 })).toThrow(
      LotteryValidationError,
    );
    expect(() => generateClosure(LOTTERIES.megasena, { poolSize: 7, gamesCount: 8 })).toThrow(
      /combinações diferentes/,
    );
  });
});
