import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ClosureResultCard } from './ClosureResultCard';
import { NumberSelectionCard } from './NumberSelectionCard';
import { SavedNotice } from './SavedNotice';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { FadeInView } from '../ui/FadeInView';
import { Stepper } from '../ui/Stepper';

import { CLOSURE_DEFAULTS } from '@/constants/closureDefaults';
import { useHistory } from '@/contexts/HistoryContext';
import { MAX_CLOSURE_GAMES, totalNumbers } from '@/core/loteria/configs';
import { generateClosure } from '@/core/loteria/generators';
import type { ClosureResult, LotteryConfig } from '@/core/loteria/types';
import { validateClosureOptions } from '@/core/loteria/validators';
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
  const defaults = CLOSURE_DEFAULTS[lottery.id];
  const [selection, setSelection] = useState(EMPTY_SELECTION);
  const [requestedPool, setRequestedPool] = useState(defaults.poolSize);
  const [gamesCount, setGamesCount] = useState(defaults.gamesCount);
  const [generated, setGenerated] = useState<Generated | null>(null);
  const [generation, setGeneration] = useState(0);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // As exclusões reduzem o pool máximo; o valor exibido acompanha esse limite.
  const maxPool = totalNumbers(lottery) - selection.excluded.length;
  const poolSize = Math.min(requestedPool, maxPool);

  const options = useMemo(
    () => ({ poolSize, gamesCount, fixed: selection.fixed, excluded: selection.excluded }),
    [poolSize, gamesCount, selection],
  );
  const validation = useMemo(() => validateClosureOptions(lottery, options), [lottery, options]);
  const errorMessage = !validation.ok ? validation.message : generationError;

  const handleGenerate = () => {
    if (!validation.ok) return;
    try {
      const result = generateClosure(lottery, options);
      setGenerated({ result, fixed: selection.fixed });
      save({ mode: 'closure', lottery: lottery.id, result, fixed: selection.fixed });
      setGeneration((value) => value + 1);
      setGenerationError(null);
    } catch (error) {
      setGenerationError(
        error instanceof Error ? error.message : 'Não foi possível gerar o fechamento.',
      );
    }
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
      </Card>

      <View style={styles.generate}>
        <Button
          label={generated ? 'Gerar novamente' : 'Gerar fechamento'}
          icon={generated ? 'refresh' : 'sparkles'}
          disabled={!validation.ok}
          onPress={handleGenerate}
        />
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
