import { StyleSheet, View } from 'react-native';

import { AppText } from '../ui/AppText';
import { Ball } from '../ui/Ball';

import { formatNumber } from '@/core/loteria/configs';
import type { NumberFrequency } from '@/core/loteria/types';
import { colors } from '@/theme';

interface FrequencyGridProps {
  frequencies: readonly NumberFrequency[];
  fixed: readonly number[];
  accentColor: string;
}

/** Quantas vezes cada dezena do pool aparece nos jogos (fixas em dourado). */
export function FrequencyGrid({ frequencies, fixed, accentColor }: FrequencyGridProps) {
  return (
    <View style={styles.grid}>
      {frequencies.map(({ number, count }) => (
        <View
          key={number}
          accessible
          accessibilityLabel={`Dezena ${formatNumber(number)}: ${count} ${count === 1 ? 'jogo' : 'jogos'}`}
          style={styles.item}
        >
          <Ball
            number={number}
            size={32}
            tone={fixed.includes(number) ? 'gold' : 'accent'}
            accentColor={accentColor}
            decorative
          />
          <AppText variant="caption" color={colors.gray}>
            ×{count}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  item: { alignItems: 'center', gap: 2, width: 38 },
});
