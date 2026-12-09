import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';

import { singleGameTierProbabilities } from '@/core/loteria/statistics';
import type { LotteryConfig } from '@/core/loteria/types';
import { colors, lotteryAccent } from '@/theme';
import { formatHits, formatOneIn } from '@/utils/format';

interface OddsCardProps {
  lottery: LotteryConfig;
}

/** Faixas de maior para menor acerto; a faixa de 0 acertos (Lotomania) vai por último. */
function sortTiers<T extends { hits: number }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    if (a.hits === 0) return 1;
    if (b.hits === 0) return -1;
    return b.hits - a.hits;
  });
}

export function OddsCard({ lottery }: OddsCardProps) {
  const rows = useMemo(() => sortTiers(singleGameTierProbabilities(lottery)), [lottery]);
  const accent = lotteryAccent[lottery.id];

  return (
    <Card borderColor={accent}>
      <View style={styles.header}>
        <AppText variant="label" color={accent}>
          Chances de um jogo
        </AppText>
        <AppText variant="caption" color={colors.gray}>
          {lottery.name} · sorteio de {lottery.drawSize} dezenas
        </AppText>
      </View>
      {rows.map((row, index) => (
        <View key={row.hits} style={[styles.row, index < rows.length - 1 && styles.rowDivider]}>
          <AppText variant="body">{formatHits(row.hits)}</AppText>
          <AppText variant="subtitle" color={colors.gold}>
            {formatOneIn(row.oneIn)}
          </AppText>
        </View>
      ))}
      <AppText variant="caption" color={colors.grayDim} style={styles.note}>
        Probabilidades matemáticas. Gerar jogos não aumenta a chance de um jogo ser sorteado.
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { gap: 2, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  note: { marginTop: 8 },
});
