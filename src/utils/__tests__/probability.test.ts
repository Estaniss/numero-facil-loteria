import { describeSetTier, formatExpected, formatPercent } from '../probability';
import { sortTiers } from '../tiers';

import type { SetTierProbability } from '@/core/loteria/types';

const row = (overrides: Partial<SetTierProbability>): SetTierProbability => ({
  hits: 11,
  rule: 'atLeast',
  probability: 0.2634,
  margin: 0,
  method: 'exact',
  upperBound: 0.9,
  ...overrides,
});

describe('formatPercent', () => {
  it('usa vírgula e casas decimais conforme o tamanho, sem notação científica', () => {
    expect(formatPercent(0)).toBe('0%');
    expect(formatPercent(1)).toBe('100%');
    expect(formatPercent(0.2634)).toBe('26,3%');
    expect(formatPercent(0.5)).toBe('50%');
    expect(formatPercent(0.0123)).toBe('1,2%');
    expect(formatPercent(0.000123)).toBe('0,012%');
    expect(formatPercent(0.000002)).toBe('0,0002%');
    expect(formatPercent(0.0000000001)).toBe('menos de 0,0001%');
  });

  it('formata a quantidade esperada com duas casas', () => {
    expect(formatExpected(0.8732)).toBe('0,87');
    expect(formatExpected(5)).toBe('5,00');
  });
});

describe('describeSetTier', () => {
  it('exato: percentual e "1 em X" truncado', () => {
    expect(describeSetTier(row({ probability: 0.25 }))).toEqual({
      label: '11 acertos ou mais',
      primary: '25%',
      secondary: '1 em 4',
    });
    expect(describeSetTier(row({ probability: 5 / 50063860, hits: 6 })).secondary).toBe(
      '1 em 10.012.772',
    );
  });

  it('faixa de 0 acertos usa "exatamente" no rótulo', () => {
    expect(describeSetTier(row({ hits: 0, rule: 'exactly' })).label).toBe('0 acertos');
  });

  it('simulação confiável mostra aproximação e margem', () => {
    const d = describeSetTier(row({ method: 'simulation', probability: 0.3, margin: 0.005 }));
    expect(d.primary).toBe('≈ 30%');
    expect(d.secondary).toBe('margem de ±0,5%');
  });

  it('simulação de faixa rara mostra só o limite máximo, nunca "0%"', () => {
    const d = describeSetTier(
      row({ method: 'simulation', probability: 0, margin: 0.0001, upperBound: 0.00002 }),
    );
    expect(d.primary).toBe('no máximo 0,002%');
    expect(d.secondary).toBe('pequena demais para estimar');
  });
});

describe('sortTiers', () => {
  it('ordena da maior para a menor faixa, com 0 acertos por último', () => {
    expect(
      sortTiers([{ hits: 0 }, { hits: 15 }, { hits: 20 }, { hits: 16 }]).map((t) => t.hits),
    ).toEqual([20, 16, 15, 0]);
  });
});
