import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { HistoryCard } from '@/components/history';
import { LotteryCard } from '@/components/lottery';
import {
  AppText,
  Ball,
  Button,
  Card,
  EmptyState,
  FadeInView,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { useHistory } from '@/contexts/HistoryContext';
import { useTelemetry } from '@/contexts/TelemetryContext';
import { LOTTERIES, LOTTERY_IDS } from '@/core/loteria/configs';
import { colors, radius, shadow } from '@/theme';
import { goToGenerate, goToMyGames, openSavedGame } from '@/utils/navigation';

export default function HomeScreen() {
  const { entries } = useHistory();
  const { track } = useTelemetry();
  const recent = entries.slice(0, 3);

  return (
    <Screen>
      <FadeInView>
        <View style={styles.brand}>
          <Ball label="N" size={40} />
          <View>
            <AppText variant="subtitle">Número Fácil</AppText>
            <AppText variant="label" color={colors.gold}>
              Loteria
            </AppText>
          </View>
        </View>
      </FadeInView>

      <FadeInView delay={80}>
        <LinearGradient
          colors={['#24386A', colors.navy700, colors.navy800]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, shadow(colors.gold, 10)]}
        >
          <View style={styles.heroBalls} pointerEvents="none">
            <Ball size={64} />
            <Ball size={36} tone="muted" />
            <Ball size={48} tone="accent" accentColor={colors.goldDark} />
          </View>
          <AppText variant="display" style={styles.heroTitle}>
            Seus jogos, bem organizados
          </AppText>
          <AppText variant="body" color={colors.gray} style={styles.heroText}>
            Gere jogos avulsos ou fechamentos balanceados para as principais loterias.
          </AppText>
          <Button label="Gerar jogos" icon="sparkles" onPress={() => goToGenerate()} />
        </LinearGradient>
      </FadeInView>

      <FadeInView delay={160} style={styles.shortcuts}>
        <Button
          label="Jogo avulso"
          icon="shuffle"
          variant="secondary"
          style={styles.shortcut}
          onPress={() => goToGenerate({ mode: 'single' })}
        />
        <Button
          label="Fechamento"
          icon="grid"
          variant="secondary"
          style={styles.shortcut}
          onPress={() => goToGenerate({ mode: 'closure' })}
        />
      </FadeInView>

      <FadeInView delay={240} style={styles.section}>
        <SectionHeader title="Loterias" caption="Escolha a modalidade para começar." />
        <View style={styles.grid}>
          {LOTTERY_IDS.map((id) => (
            <LotteryCard
              key={id}
              lottery={LOTTERIES[id]}
              style={styles.gridItem}
              onPress={() => {
                track({ name: 'lottery_selected', lottery: id });
                goToGenerate({ lottery: id });
              }}
            />
          ))}
        </View>
      </FadeInView>

      <FadeInView delay={320} style={styles.section}>
        <SectionHeader title="Últimos jogos salvos" />
        {recent.length === 0 ? (
          <Card>
            <EmptyState
              icon="albums-outline"
              title="Nenhum jogo salvo ainda"
              description="Os jogos que você gerar aparecem aqui."
            />
          </Card>
        ) : (
          <>
            {recent.map((entry) => (
              <HistoryCard key={entry.id} entry={entry} onPress={() => openSavedGame(entry.id)} />
            ))}
            {entries.length > recent.length && (
              <Button label="Ver todos os jogos" variant="ghost" onPress={goToMyGames} />
            )}
          </>
        )}
      </FadeInView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hero: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(245,196,81,0.35)',
    padding: 20,
    gap: 10,
    overflow: 'hidden',
  },
  heroBalls: {
    position: 'absolute',
    right: -6,
    top: 14,
    gap: 6,
    alignItems: 'center',
    opacity: 0.9,
  },
  heroTitle: { maxWidth: '70%', marginTop: 4 },
  heroText: { maxWidth: '78%', marginBottom: 10 },
  shortcuts: { flexDirection: 'row', gap: 12 },
  shortcut: { flex: 1 },
  section: { gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gridItem: { flexBasis: '47.5%', flexGrow: 1 },
});
