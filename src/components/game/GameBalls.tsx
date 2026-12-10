import { StyleSheet, View } from 'react-native';

import { Ball } from '../ui/Ball';

import { formatNumber } from '@/core/loteria/configs';

interface GameBallsProps {
  numbers: readonly number[];
}

function ballSize(count: number): number {
  if (count <= 15) return 44;
  if (count <= 25) return 40;
  return 30;
}

/** Jogo em bolas numeradas. Para leitores de tela, é lido como uma única lista. */
export function GameBalls({ numbers }: GameBallsProps) {
  const size = ballSize(numbers.length);
  return (
    <View
      accessible
      accessibilityLabel={`Dezenas: ${numbers.map(formatNumber).join(', ')}`}
      style={[styles.wrap, { gap: size > 36 ? 10 : 6 }]}
    >
      {numbers.map((n) => (
        <Ball key={n} number={n} size={size} decorative />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});
