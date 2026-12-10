import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '../ui/AppText';
import { Ball } from '../ui/Ball';

import type { LotteryConfig } from '@/core/loteria/types';
import { colors, lotteryAccent, mix, radius } from '@/theme';

interface LotteryChipProps {
  lottery: LotteryConfig;
  selected: boolean;
  onPress: () => void;
}

/** Seletor compacto de modalidade (usado na tela Gerar). */
export function LotteryChip({ lottery, selected, onPress }: LotteryChipProps) {
  const accent = lotteryAccent[lottery.id];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={lottery.name}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderColor: selected ? accent : colors.border,
          backgroundColor: selected ? mix(accent, colors.navy900, 0.7) : colors.navy800,
        },
      ]}
    >
      <Ball
        label={String(lottery.picksPerGame)}
        size={26}
        tone="accent"
        accentColor={accent}
        decorative
      />
      <AppText variant="subtitle" color={selected ? colors.white : colors.gray}>
        {lottery.name}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
});
