import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

import { expectedPrizedGames } from '@/core/loteria/statistics';
import type { LotteryConfig, SetTierProbability } from '@/core/loteria/types';
import { useSetProbabilities } from '@/hooks/useSetProbabilities';
import { colors } from '@/theme';
import { describeSetTier, formatExpected } from '@/utils/probability';
import { sortTiers } from '@/utils/tiers';

interface SetProbabilityCardProps {
  lottery: LotteryConfig;
  games: readonly (readonly number[])[];
}

function methodNote(rows: readonly SetTierProbability[]): string {
  const first = rows[0];
  if (first?.method === 'simulation') {
    return `Estimativa por simulação de ${first.trials} sorteios, considerando a sobreposição entre os jogos.`;
  }
  return 'Cálculo exato, considerando a sobreposição entre os jogos.';
}

export function SetProbabilityCard({ lottery, games }: SetProbabilityCardProps) {
  const { state, retry } = useSetProbabilities(lottery, games);
  const expected = expectedPrizedGames(lottery, games.length);

  return (
    <Card>
      <AppText variant="subtitle" style={styles.title}>
        Chances do conjunto
      </AppText>

      <View style={styles.expected}>
        <AppText variant="body">Jogos premiados esperados</AppText>
        <AppText variant="subtitle" color={colors.gold}>
          {formatExpected(expected)} de {games.length}
        </AppText>
      </View>
      <AppText variant="caption" color={colors.grayDim}>
        Média esperada ao longo de muitos sorteios, não uma previsão.
      </AppText>

      <AppText variant="label" color={colors.gray} style={styles.sectionLabel}>
        Pelo menos um jogo na faixa
      </AppText>

      {state.status === 'loading' && (
        <View
          style={styles.loading}
          accessibilityRole="progressbar"
          accessibilityLabel="Calculando as chances do conjunto"
        >
          <ActivityIndicator color={colors.gold} />
          <AppText variant="caption" color={colors.gray}>
            Calculando{state.progress === null ? '…' : ` ${Math.round(state.progress * 100)}%`}
          </AppText>
        </View>
      )}

      {state.status === 'error' && (
        <View style={styles.errorBox}>
          <AppText variant="caption" color={colors.danger} accessibilityRole="alert">
            Não foi possível calcular as chances.
          </AppText>
          <Button label="Tentar novamente" variant="secondary" onPress={retry} />
        </View>
      )}

      {state.status === 'done' && (
        <>
          {sortTiers(state.rows).map((row, index, list) => {
            const { label, primary, secondary } = describeSetTier(row);
            return (
              <View
                key={row.hits}
                accessible
                accessibilityLabel={`${label}: ${primary}${secondary ? `, ${secondary}` : ''}`}
                style={[styles.row, index < list.length - 1 && styles.rowDivider]}
              >
                <AppText variant="body">{label}</AppText>
                <View style={styles.values}>
                  <AppText variant="subtitle" color={colors.gold}>
                    {primary}
                  </AppText>
                  {secondary && (
                    <AppText variant="caption" color={colors.gray}>
                      {secondary}
                    </AppText>
                  )}
                </View>
              </View>
            );
          })}
          <AppText variant="caption" color={colors.grayDim} style={styles.note}>
            {methodNote(state.rows)}
          </AppText>
        </>
      )}

      <AppText variant="caption" color={colors.grayDim} style={styles.note}>
        Probabilidades matemáticas. Gerar jogos ou montar fechamentos não aumenta a chance de um
        jogo ser sorteado.
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 12 },
  expected: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionLabel: { marginTop: 18, marginBottom: 4 },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  errorBox: { gap: 10, paddingVertical: 8 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  values: { alignItems: 'flex-end', flexShrink: 1 },
  note: { marginTop: 10 },
});
