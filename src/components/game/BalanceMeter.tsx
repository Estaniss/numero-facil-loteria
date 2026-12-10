import { StyleSheet, View } from 'react-native';

import { AppText } from '../ui/AppText';

import type { ClosureBalance } from '@/core/loteria/types';
import { colors, radius } from '@/theme';

interface BalanceMeterProps {
  balance: ClosureBalance;
}

function level(score: number) {
  if (score >= 0.999) return { label: 'Equilíbrio ótimo', color: colors.success };
  if (score >= 0.6) return { label: 'Equilíbrio bom', color: colors.gold };
  return { label: 'Equilíbrio parcial', color: '#F59A3C' };
}

function times(count: number): string {
  return count === 1 ? '1 vez' : `${count} vezes`;
}

/** Indicador visual do quão uniforme é a frequência das dezenas variáveis. */
export function BalanceMeter({ balance }: BalanceMeterProps) {
  const { label, color } = level(balance.score);
  const percent = Math.round(balance.score * 100);
  const detail =
    balance.minCount === balance.maxCount
      ? `Cada dezena variável aparece ${times(balance.minCount)}.`
      : `Cada dezena variável aparece entre ${balance.minCount} e ${times(balance.maxCount)}.`;

  return (
    <View style={styles.root}>
      <View style={styles.row}>
        <AppText variant="subtitle" color={color}>
          {label}
        </AppText>
        <AppText variant="caption" color={colors.gray}>
          {percent}%
        </AppText>
      </View>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={`${label}, ${percent}%`}
        accessibilityValue={{ min: 0, max: 100, now: percent }}
        style={styles.track}
      >
        <View style={[styles.fill, { width: `${percent}%`, backgroundColor: color }]} />
      </View>
      <AppText variant="caption" color={colors.gray}>
        {detail}
      </AppText>
      {!balance.coversAllPool && (
        <AppText variant="caption" color="#F59A3C">
          O pool tem mais dezenas do que vagas nos jogos: algumas dezenas ficam de fora.
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  track: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.navy800,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.pill },
});
