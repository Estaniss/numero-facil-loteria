import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LotteryCard, OddsCard } from '@/components/lottery';
import {
  AppText,
  Card,
  FadeInView,
  Screen,
  SectionHeader,
  SegmentedControl,
} from '@/components/ui';
import { LOTTERIES, LOTTERY_IDS } from '@/core/loteria/configs';
import type { LotteryId } from '@/core/loteria/types';
import { colors, lotteryAccent } from '@/theme';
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

  return (
    <Screen>
      <FadeInView style={styles.section}>
        <SectionHeader title="Gerar jogos" caption="Escolha a modalidade e o tipo de geração." />
      </FadeInView>

      <FadeInView delay={80} style={styles.section}>
        <AppText variant="label" color={colors.gray}>
          Modalidade
        </AppText>
        <View style={styles.grid}>
          {LOTTERY_IDS.map((id) => (
            <LotteryCard
              key={id}
              lottery={LOTTERIES[id]}
              selected={id === lotteryId}
              style={styles.gridItem}
              onPress={() => setLotteryId(id)}
            />
          ))}
        </View>
      </FadeInView>

      <FadeInView delay={160} style={styles.section}>
        <AppText variant="label" color={colors.gray}>
          Tipo de geração
        </AppText>
        <SegmentedControl options={MODE_OPTIONS} value={mode} onChange={setMode} />
        <Card borderColor={lotteryAccent[lotteryId]}>
          <AppText variant="body" color={colors.gray}>
            {MODE_DESCRIPTION[mode]}
          </AppText>
        </Card>
      </FadeInView>

      <FadeInView delay={240}>
        <OddsCard lottery={lottery} />
      </FadeInView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gridItem: { flexBasis: '47.5%', flexGrow: 1 },
});
