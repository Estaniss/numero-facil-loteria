import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Ball, type BallTone } from '../ui/Ball';

import { formatNumber, numberRange } from '@/core/loteria/configs';
import type { LotteryConfig } from '@/core/loteria/types';
import type { NumberSelection } from '@/utils/selection';

interface NumberGridProps {
  lottery: LotteryConfig;
  selection: NumberSelection;
  onToggle: (value: number) => void;
}

// Largura útil: tela - padding da tela (2 x 16) - padding e borda do card (2 x 17).
const HORIZONTAL_CHROME = 66;

function layoutFor(count: number, width: number) {
  const columns = count <= 25 ? 5 : count <= 60 ? 6 : count <= 80 ? 8 : 10;
  const gap = count <= 25 ? 8 : count <= 60 ? 6 : count <= 80 ? 5 : 4;
  const size = Math.min(46, Math.floor((width - gap * (columns - 1)) / columns));
  return { gap, size: Math.max(24, size) };
}

export function NumberGrid({ lottery, selection, onToggle }: NumberGridProps) {
  const { width } = useWindowDimensions();
  const numbers = numberRange(lottery);
  const { gap, size } = layoutFor(numbers.length, width - HORIZONTAL_CHROME);

  return (
    <View style={[styles.grid, { gap }]}>
      {numbers.map((n) => {
        const isFixed = selection.fixed.includes(n);
        const isExcluded = selection.excluded.includes(n);
        const tone: BallTone = isFixed ? 'gold' : isExcluded ? 'danger' : 'muted';
        const state = isFixed ? 'fixa' : isExcluded ? 'excluída' : 'livre';
        return (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={`Dezena ${formatNumber(n)}, ${state}`}
            accessibilityState={{ selected: isFixed || isExcluded }}
            hitSlop={2}
            onPress={() => onToggle(n)}
          >
            <Ball number={n} size={size} tone={tone} decorative />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
