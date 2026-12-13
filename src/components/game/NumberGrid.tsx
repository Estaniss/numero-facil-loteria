import { memo } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Ball, type BallTone } from '../ui/Ball';

import { formatNumber, numberRange } from '@/core/loteria/configs';
import type { LotteryConfig } from '@/core/loteria/types';
import type { NumberSelection } from '@/utils/selection';

interface NumberGridProps {
  lottery: LotteryConfig;
  selection: NumberSelection;
  /** Deve ser estável entre renderizações, para as células não renderizarem sem necessidade. */
  onToggle: (value: number) => void;
}

type CellState = 'free' | 'fixed' | 'excluded';

const CELL_TONE: Record<CellState, BallTone> = { free: 'muted', fixed: 'gold', excluded: 'danger' };
const CELL_LABEL: Record<CellState, string> = {
  free: 'livre',
  fixed: 'fixa',
  excluded: 'excluída',
};

// Largura útil: tela - padding da tela (2 x 16) - padding e borda do card (2 x 17).
const HORIZONTAL_CHROME = 66;

function layoutFor(count: number, width: number) {
  const columns = count <= 25 ? 5 : count <= 60 ? 6 : count <= 80 ? 8 : 10;
  const gap = count <= 25 ? 8 : count <= 60 ? 6 : count <= 80 ? 5 : 4;
  const size = Math.min(46, Math.floor((width - gap * (columns - 1)) / columns));
  return { gap, size: Math.max(24, size) };
}

interface NumberCellProps {
  value: number;
  size: number;
  state: CellState;
  onToggle: (value: number) => void;
}

/** Uma dezena da grade. Só renderiza de novo quando o seu próprio estado muda. */
const NumberCell = memo(function NumberCell({ value, size, state, onToggle }: NumberCellProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Dezena ${formatNumber(value)}, ${CELL_LABEL[state]}`}
      accessibilityState={{ selected: state !== 'free' }}
      hitSlop={2}
      onPress={() => onToggle(value)}
    >
      <Ball number={value} size={size} tone={CELL_TONE[state]} decorative />
    </Pressable>
  );
});

export function NumberGrid({ lottery, selection, onToggle }: NumberGridProps) {
  const { width } = useWindowDimensions();
  const numbers = numberRange(lottery);
  const { gap, size } = layoutFor(numbers.length, width - HORIZONTAL_CHROME);
  const fixed = new Set(selection.fixed);
  const excluded = new Set(selection.excluded);

  return (
    <View style={[styles.grid, { gap }]}>
      {numbers.map((n) => (
        <NumberCell
          key={n}
          value={n}
          size={size}
          state={fixed.has(n) ? 'fixed' : excluded.has(n) ? 'excluded' : 'free'}
          onToggle={onToggle}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
