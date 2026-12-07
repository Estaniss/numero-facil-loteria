import { LOTTERIES, LOTTERY_IDS, formatNumber, numberRange, totalNumbers } from '..';

describe('configs das loterias', () => {
  it('define as quatro modalidades da spec', () => {
    expect(LOTTERY_IDS.sort()).toEqual(['lotofacil', 'lotomania', 'megasena', 'quina']);
  });

  it.each([
    ['lotofacil', 15, 1, 25],
    ['megasena', 6, 1, 60],
    ['quina', 5, 1, 80],
    ['lotomania', 50, 0, 99],
  ] as const)('%s: %i dezenas em %i–%i', (id, picks, min, max) => {
    const c = LOTTERIES[id];
    expect(c.picksPerGame).toBe(picks);
    expect(c.minNumber).toBe(min);
    expect(c.maxNumber).toBe(max);
    expect(numberRange(c)).toHaveLength(totalNumbers(c));
  });

  it('Lotomania sorteia 20 dezenas e inclui a faixa de 0 acertos', () => {
    expect(LOTTERIES.lotomania.drawSize).toBe(20);
    expect(LOTTERIES.lotomania.prizeTiers).toContain(0);
  });

  it('formata dezenas com dois dígitos', () => {
    expect(formatNumber(0)).toBe('00');
    expect(formatNumber(7)).toBe('07');
    expect(formatNumber(80)).toBe('80');
  });
});
