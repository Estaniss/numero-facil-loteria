import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ClosureResultCard } from './ClosureResultCard';
import { LargeClosureNotice } from './LargeClosureNotice';
import { NumberSelectionCard } from './NumberSelectionCard';
import { SavedNotice } from './SavedNotice';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { FadeInView } from '../ui/FadeInView';
import { Stepper } from '../ui/Stepper';

import { CLOSURE_DEFAULTS } from '@/constants/closureDefaults';
import { useAds } from '@/contexts/AdsContext';
import { useHistory } from '@/contexts/HistoryContext';
import { useTelemetry } from '@/contexts/TelemetryContext';
import { MAX_CLOSURE_GAMES, totalNumbers } from '@/core/loteria/configs';
import { generateClosure } from '@/core/loteria/generators';
import type { ClosureResult, LotteryConfig } from '@/core/loteria/types';
import { validateClosureOptions } from '@/core/loteria/validators';
import { FREE_CLOSURE_GAMES } from '@/services/ads';
import { colors } from '@/theme';
import { EMPTY_SELECTION } from '@/utils/selection';

interface ClosurePanelProps {
  lottery: LotteryConfig;
}

interface Generated {
  result: ClosureResult;
  fixed: readonly number[];
}

export function ClosurePanel({ lottery }: ClosurePanelProps) {
  const { save } = useHistory();
  const { track, recordError } = useTelemetry();
  const { largeClosureUnlocked, requestLargeClosureUnlock, notifyClosureGenerated } = useAds();
  const defaults = CLOSURE_DEFAULTS[lottery.id];
  const [selection, setSelection] = useState(EMPTY_SELECTION);
  const [requestedPool, setRequestedPool] = useState(defaults.poolSize);
  const [gamesCount, setGamesCount] = useState(defaults.gamesCount);
  const [generated, setGenerated] = useState<Generated | null>(null);
  const [generation, setGeneration] = useState(0);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [waitingForAd, setWaitingForAd] = useState(false);
  const [adNotice, setAdNotice] = useState<string | null>(null);

  // As exclusões reduzem o pool máximo; o valor exibido acompanha esse limite.
  const maxPool = totalNumbers(lottery) - selection.excluded.length;
  const poolSize = Math.min(requestedPool, maxPool);

  const options = useMemo(
    () => ({ poolSize, gamesCount, fixed: selection.fixed, excluded: selection.excluded }),
    [poolSize, gamesCount, selection],
  );
  const validation = useMemo(() => validateClosureOptions(lottery, options), [lottery, options]);
  const errorMessage = !validation.ok ? validation.message : generationError;
  const needsUnlock = gamesCount > FREE_CLOSURE_GAMES && !largeClosureUnlocked;

  const generate = () => {
    try {
      const result = generateClosure(lottery, options);
      setGenerated({ result, fixed: selection.fixed });
      save({ mode: 'closure', lottery: lottery.id, result, fixed: selection.fixed });
      setGeneration((value) => value + 1);
      setGenerationError(null);
      track({
        name: 'closure_generated',
        lottery: lottery.id,
        poolSize: options.poolSize,
        gamesCount: options.gamesCount,
        fixedCount: selection.fixed.length,
        excludedCount: selection.excluded.length,
        balanceOptimal: result.balance.isOptimal,
      });
      notifyClosureGenerated();
    } catch (error) {
      recordError(error, 'generateClosure');
      setGenerationError(
        error instanceof Error ? error.message : 'Não foi possível gerar o fechamento.',
      );
    }
  };

  const handleGenerate = async () => {
    if (!validation.ok || waitingForAd) return;
    setAdNotice(null);

    if (needsUnlock) {
      setWaitingForAd(true);
      const outcome = await requestLargeClosureUnlock();
      setWaitingForAd(false);
      if (outcome === 'dismissed') {
        setAdNotice(
          `Assista ao anúncio até o final para liberar fechamentos com mais de ${FREE_CLOSURE_GAMES} jogos.`,
        );
        return;
      }
      // Sem anúncio disponível (offline, sem preenchimento) o app nunca bloqueia o usuário.
      if (outcome === 'unavailable') {
        setAdNotice('Anúncio indisponível no momento. Liberamos este fechamento.');
      }
    }
    generate();
  };

  return (
    <View style={styles.root}>
      <Card>
        <AppText variant="subtitle" style={styles.title}>
          Configuração do fechamento
        </AppText>
        <View style={styles.steppers}>
          <Stepper
            label="Dezenas no pool"
            value={poolSize}
            min={lottery.picksPerGame}
            max={maxPool}
            onChange={setRequestedPool}
          />
          <Stepper
            label="Jogos"
            value={gamesCount}
            min={1}
            max={MAX_CLOSURE_GAMES}
            onChange={setGamesCount}
          />
        </View>
        <LargeClosureNotice gamesCount={gamesCount} />
      </Card>

      <View style={styles.generate}>
        <Button
          label={
            needsUnlock
              ? 'Assistir anúncio e gerar'
              : generated
                ? 'Gerar novamente'
                : 'Gerar fechamento'
          }
          icon={needsUnlock ? 'play-circle' : generated ? 'refresh' : 'sparkles'}
          disabled={!validation.ok}
          loading={waitingForAd}
          onPress={handleGenerate}
        />
        {adNotice && (
          <AppText variant="caption" color={colors.gray}>
            {adNotice}
          </AppText>
        )}
        {errorMessage && (
          <AppText variant="caption" color={colors.danger} accessibilityRole="alert">
            {errorMessage}
          </AppText>
        )}
      </View>

      {generated && (
        <FadeInView key={generation}>
          <ClosureResultCard lottery={lottery} result={generated.result} fixed={generated.fixed} />
          <SavedNotice />
        </FadeInView>
      )}

      <NumberSelectionCard lottery={lottery} selection={selection} onChange={setSelection} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 16 },
  title: { marginBottom: 14 },
  steppers: { gap: 14 },
  generate: { gap: 8 },
});
