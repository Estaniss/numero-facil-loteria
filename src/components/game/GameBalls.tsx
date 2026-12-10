import { StyleSheet, View } from 'react-native';

import { Ball, type BallTone } from '../ui/Ball';

import { formatNumber } from '@/core/loteria/configs';

interface GameBallsProps {
  numbers: readonly number[];
  /** Tamanho da bola; por padrão varia com a quantidade de dezenas. */
  size?: number;
  tone?: BallTone;
  accentColor?: string;
  /** Dezenas destacadas em dourado (ex.: fixas). */
  highlight?: readonly number[];
  /** Prefixo lido por leitores de tela (ex.: "Jogo 1"). */
  label?: string;
}

function defaultSize(count: number): number {
  if (count <= 15) return 44;
  if (count <= 25) return 40;
  return 30;
}

/** Jogo em bolas numeradas. Para leitores de tela, é lido como uma única lista. */
export function GameBalls({
  numbers,
  size = defaultSize(numbers.length),
  tone = 'gold',
  accentColor,
  highlight = [],
  label,
}: GameBallsProps) {
  const spoken = `Dezenas: ${numbers.map(formatNumber).join(', ')}`;
  return (
    <View
      accessible
      accessibilityLabel={label ? `${label}. ${spoken}` : spoken}
      style={[styles.wrap, { gap: size > 36 ? 10 : size > 26 ? 6 : 4 }]}
    >
      {numbers.map((n) => (
        <Ball
          key={n}
          number={n}
          size={size}
          tone={highlight.includes(n) ? 'gold' : tone}
          accentColor={accentColor}
          decorative
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});
