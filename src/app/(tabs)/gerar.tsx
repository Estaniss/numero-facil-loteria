import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ClosurePanel, SingleGamePanel } from '@/components/game';
import { LotteryChip, OddsCard } from '@/components/lottery';
import { AppText, FadeInView, Screen, SectionHeader, SegmentedControl } from '@/components/ui';
import { useTelemetry } from '@/contexts/TelemetryContext';
import { LOTTERIES, LOTTERY_IDS } from '@/core/loteria/configs';
import type { LotteryId } from '@/core/loteria/types';
import { useMountedOnce } from '@/hooks/useMountedOnce';
import { colors } from '@/theme';
import { parseLottery, parseMode, type GenerationMode } from '@/utils/params';

const MODE_OPTIONS = [
  { value: 'single', label: 'Jogo avulso', icon: 'shuffle' },
  { value: 'closure', label: 'Fechamento', icon: 'grid' },
] as const;

const MODE_DESCRIPTION: Record<GenerationMode, string> = {
  single:
    'Gera uma combinação aleatória respeitando as regras da modalidade. Você pode fixar ou excluir dezenas.',
  closure:
    'Distribui as dezenas de um pool de forma equilibrada entre vários jogos, sem repetir combinações. Não garante premiação.',
};

export default function GenerateScreen() {
  const { track } = useTelemetry();
  const params = useLocalSearchParams<{ lottery?: string; mode?: string; ts?: string }>();
  const [lotteryId, setLotteryId] = useState<LotteryId>(
    parseLottery(params.lottery) ?? 'lotofacil',
  );
  const [mode, setMode] = useState<GenerationMode>(parseMode(params.mode) ?? 'single');

  // Reaplica a escolha vinda da tela inicial (o `ts` muda a cada navegação).
  useEffect(() => {
    const fromLottery = parseLottery(params.lottery);
    const fromMode = parseMode(params.mode);
    if (fromLottery) setLotteryId(fromLottery);
    if (fromMode) setMode(fromMode);
  }, [params.lottery, params.mode, params.ts]);

  const lottery = LOTTERIES[lotteryId];
  // Cada painel só é montado na primeira vez que é usado e depois permanece montado.
  const singleMounted = useMountedOnce(mode === 'single');
  const closureMounted = useMountedOnce(mode === 'closure');

  return (
    <Screen>
      <FadeInView>
        <SectionHeader title="Gerar jogos" />
      </FadeInView>

      <FadeInView delay={60} style={styles.section}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {LOTTERY_IDS.map((id) => (
            <LotteryChip
              key={id}
              lottery={LOTTERIES[id]}
              selected={id === lotteryId}
              onPress={() => {
                if (id !== lotteryId) track({ name: 'lottery_selected', lottery: id });
                setLotteryId(id);
              }}
            />
          ))}
        </ScrollView>
        <SegmentedControl options={MODE_OPTIONS} value={mode} onChange={setMode} />
        <AppText variant="caption" color={colors.gray}>
          {MODE_DESCRIPTION[mode]}
        </AppText>
      </FadeInView>

      {/* Depois de usados, os painéis ficam montados para não perder resultado e seleção. */}
      {singleMounted && (
        <View style={mode === 'single' ? undefined : styles.hidden}>
          <SingleGamePanel key={`single-${lotteryId}`} lottery={lottery} />
        </View>
      )}
      {closureMounted && (
        <View style={mode === 'closure' ? undefined : styles.hidden}>
          <ClosurePanel key={`closure-${lotteryId}`} lottery={lottery} />
        </View>
      )}

      <FadeInView delay={120}>
        <OddsCard lottery={lottery} />
      </FadeInView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  chips: { gap: 8, paddingRight: 8 },
  hidden: { display: 'none' },
});
