import type { LotteryId } from '@/core/loteria/types';

export const colors = {
  navy900: '#10182B',
  navy800: '#142038',
  navy700: '#192744',
  navy600: '#223459',
  gold: '#F5C451',
  goldDark: '#D99E2B',
  goldLight: '#FFE08A',
  white: '#FFFFFF',
  gray: '#A7B0C0',
  grayDim: '#6F7A91',
  border: 'rgba(255,255,255,0.08)',
  borderStrong: 'rgba(255,255,255,0.18)',
  danger: '#FF6B6B',
  success: '#4ADE80',
} as const;

/** Cor complementar de cada modalidade, ajustada para fundo azul-marinho. */
export const lotteryAccent: Readonly<Record<LotteryId, string>> = {
  lotofacil: '#B05CD6',
  megasena: '#2FB57D',
  quina: '#5B6CF0',
  lotomania: '#F59A3C',
};

function parseHex(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

/** Mistura `hex` com `target` (t = 0 mantém `hex`, t = 1 vira `target`). */
export function mix(hex: string, target: string, t: number): string {
  const [r1, g1, b1] = parseHex(hex);
  const [r2, g2, b2] = parseHex(target);
  const channel = (a: number, b: number) =>
    Math.round(a + (b - a) * t)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(r1, r2)}${channel(g1, g2)}${channel(b1, b2)}`;
}
