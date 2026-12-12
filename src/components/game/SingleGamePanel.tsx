import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameBalls } from './GameBalls';
import { NumberSelectionCard } from './NumberSelectionCard';
import { SavedNotice } from './SavedNotice';
import { ShareActions } from './ShareActions';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { FadeInView } from '../ui/FadeInView';

import { useHistory } from '@/contexts/HistoryContext';
import { useTelemetry } from '@/contexts/TelemetryContext';
import { generateSingleGame } from '@/core/loteria/generators';
import type { LotteryConfig } from '@/core/loteria/types';
import { validateSingleGameOptions } from '@/core/loteria/validators';
import { formatSingleGame } from '@/services/sharing';
import { colors, lotteryAccent } from '@/theme';
import { EMPTY_SELECTION } from '@/utils/selection';

interface SingleGamePanelProps {
  lottery: LotteryConfig;
}

export function SingleGamePanel({ lottery }: SingleGamePanelProps) {
  const [selection, setSelection] = useState(EMPTY_SELECTION);
  const [game, setGame] = useState<number[] | null>(null);
  const [generation, setGeneration] = useState(0);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const { save } = useHistory();
  const { track, recordError } = useTelemetry();
  const accent = lotteryAccent[lottery.id];
  const validation = useMemo(
    () => validateSingleGameOptions(lottery, selection),
    [lottery, selection],
  );
  const errorMessage = !validation.ok ? validation.message : generationError;

  const handleGenerate = () => {
    if (!validation.ok) return;
    try {
      const generated = generateSingleGame(lottery, selection);
      setGame(generated);
      save({ mode: 'single', lottery: lottery.id, game: generated });
      track({
        name: 'single_game_generated',
        lottery: lottery.id,
        fixedCount: selection.fixed.length,
        excludedCount: selection.excluded.length,
      });
      setGeneration((value) => value + 1);
      setGenerationError(null);
    } catch (error) {
      recordError(error, 'generateSingleGame');
      setGenerationError(error instanceof Error ? error.message : 'Não foi possível gerar o jogo.');
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.generate}>
        <Button
          label={game ? 'Gerar novamente' : 'Gerar jogo'}
          icon={game ? 'refresh' : 'sparkles'}
          disabled={!validation.ok}
          onPress={handleGenerate}
        />
        {errorMessage && (
          <AppText variant="caption" color={colors.danger} accessibilityRole="alert">
            {errorMessage}
          </AppText>
        )}
      </View>

      {game && (
        <FadeInView key={generation}>
          <Card borderColor={accent}>
            <View style={styles.resultHeader}>
              <AppText variant="label" color={accent}>
                Seu jogo
              </AppText>
              <AppText variant="caption" color={colors.gray}>
                {game.length} dezenas
              </AppText>
            </View>
            <GameBalls numbers={game} />
            <ShareActions
              text={formatSingleGame(lottery, game)}
              lottery={lottery.id}
              mode="single"
            />
            <SavedNotice />
          </Card>
        </FadeInView>
      )}

      <NumberSelectionCard lottery={lottery} selection={selection} onChange={setSelection} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 16 },
  generate: { gap: 8 },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
});
