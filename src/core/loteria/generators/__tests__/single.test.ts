import { LOTTERIES, LOTTERY_IDS } from '../../configs';
import { validateSingleGameOptions } from '../../validators';
import { LotteryValidationError, createSeededRandom, generateSingleGame } from '..';

describe('generateSingleGame', () => {
  it.each(LOTTERY_IDS)('%s: gera a quantidade correta, única, ordenada e no intervalo', (id) => {
    const c = LOTTERIES[id];
    const rnd = createSeededRandom(42);
    for (let i = 0; i < 200; i++) {
      const game = generateSingleGame(c, {}, rnd);
      expect(game).toHaveLength(c.picksPerGame);
      expect(new Set(game).size).toBe(c.picksPerGame);
      expect([...game].sort((a, b) => a - b)).toEqual(game);
      expect(Math.min(...game)).toBeGreaterThanOrEqual(c.minNumber);
      expect(Math.max(...game)).toBeLessThanOrEqual(c.maxNumber);
    }
  });

  it('é determinístico com a mesma semente', () => {
    const c = LOTTERIES.megasena;
    expect(generateSingleGame(c, {}, createSeededRandom(7))).toEqual(
      generateSingleGame(c, {}, createSeededRandom(7)),
    );
  });

  it('inclui dezenas fixas e evita excluídas', () => {
    const c = LOTTERIES.lotofacil;
    const rnd = createSeededRandom(1);
    for (let i = 0; i < 100; i++) {
      const game = generateSingleGame(c, { fixed: [1, 25], excluded: [2, 3, 4] }, rnd);
      expect(game).toEqual(expect.arrayContaining([1, 25]));
      expect(game.some((n) => [2, 3, 4].includes(n))).toBe(false);
      expect(game).toHaveLength(15);
    }
  });

  it('aceita fixas completando o jogo inteiro', () => {
    const c = LOTTERIES.quina;
    expect(generateSingleGame(c, { fixed: [5, 1, 9, 80, 40] })).toEqual([1, 5, 9, 40, 80]);
  });

  it('aceita a dezena 00 na Lotomania', () => {
    const game = generateSingleGame(LOTTERIES.lotomania, { fixed: [0] }, createSeededRandom(3));
    expect(game[0]).toBe(0);
  });

  it('com exclusões no limite, usa exatamente as dezenas restantes', () => {
    const c = LOTTERIES.lotofacil; // 25 - 10 excluídas = 15 disponíveis
    const excluded = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(generateSingleGame(c, { excluded })).toEqual(
      [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25],
    );
  });

  it('distribui as dezenas de forma aproximadamente uniforme', () => {
    const c = LOTTERIES.megasena;
    const rnd = createSeededRandom(2024);
    const runs = 20000;
    const freq = new Map<number, number>();
    for (let i = 0; i < runs; i++) {
      for (const n of generateSingleGame(c, {}, rnd)) freq.set(n, (freq.get(n) ?? 0) + 1);
    }
    const expected = (runs * c.picksPerGame) / 60; // 2000
    for (let n = 1; n <= 60; n++) {
      expect(Math.abs((freq.get(n) ?? 0) - expected)).toBeLessThan(expected * 0.1);
    }
  });

  it('lança erro claro para opções inválidas', () => {
    const c = LOTTERIES.lotofacil;
    expect(() => generateSingleGame(c, { fixed: [30] })).toThrow(LotteryValidationError);
    expect(() => generateSingleGame(c, { fixed: [1], excluded: [1] })).toThrow(/ao mesmo tempo/);
  });
});

describe('validateSingleGameOptions', () => {
  const c = LOTTERIES.lotofacil;
  const code = (o: Parameters<typeof validateSingleGameOptions>[1]) => {
    const r = validateSingleGameOptions(c, o);
    return r.ok ? 'OK' : r.code;
  };

  it('valida casos válidos e inválidos', () => {
    expect(code({})).toBe('OK');
    expect(code({ fixed: [1, 2], excluded: [3] })).toBe('OK');
    expect(code({ fixed: [0] })).toBe('OUT_OF_RANGE');
    expect(code({ excluded: [26] })).toBe('OUT_OF_RANGE');
    expect(code({ fixed: [1.5] })).toBe('INVALID_NUMBER');
    expect(code({ fixed: [NaN] })).toBe('INVALID_NUMBER');
    expect(code({ fixed: [1, 1] })).toBe('DUPLICATE_NUMBER');
    expect(code({ fixed: [1], excluded: [1] })).toBe('FIXED_EXCLUDED_CONFLICT');
    expect(code({ fixed: Array.from({ length: 16 }, (_, i) => i + 1) })).toBe('TOO_MANY_FIXED');
    expect(code({ excluded: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] })).toBe('NOT_ENOUGH_NUMBERS');
  });
});
