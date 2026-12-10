import { formatHits, formatOneIn } from './format';

import type { SetTierProbability } from '@/core/loteria/types';

/** 0.2634 -> "26,3%"; valores pequenos ganham casas decimais; sem notação científica. */
export function formatPercent(probability: number): string {
  if (probability <= 0) return '0%';
  const pct = probability * 100;
  if (pct < 0.0001) return 'menos de 0,0001%';
  const digits = pct >= 1 ? 1 : pct >= 0.01 ? 3 : 5;
  const text = pct
    .toFixed(digits)
    .replace(/\.?0+$/, '')
    .replace('.', ',');
  return `${text}%`;
}

/** 0.8732 -> "0,87" (jogos premiados esperados). */
export function formatExpected(value: number): string {
  return value.toFixed(2).replace('.', ',');
}

export interface TierDescription {
  label: string;
  primary: string;
  secondary?: string;
}

/**
 * Texto de uma faixa do conjunto. Na simulação, faixas raras demais para estimar
 * mostram apenas o limite máximo exato, em vez de um "0%" enganoso.
 */
export function describeSetTier(row: SetTierProbability): TierDescription {
  const label = row.rule === 'exactly' ? formatHits(row.hits) : `${row.hits} acertos ou mais`;
  const p = row.probability;

  if (row.method === 'exact') {
    return {
      label,
      primary: formatPercent(p),
      secondary: p > 0 ? formatOneIn(1 / p) : undefined,
    };
  }
  if (p > 0 && p >= row.margin * 2) {
    return {
      label,
      primary: `≈ ${formatPercent(p)}`,
      secondary: `margem de ±${formatPercent(row.margin)}`,
    };
  }
  return {
    label,
    primary: `no máximo ${formatPercent(row.upperBound)}`,
    secondary: 'pequena demais para estimar',
  };
}
