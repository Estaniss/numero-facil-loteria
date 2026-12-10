import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameBalls } from './GameBalls';
import { NumberGrid } from './NumberGrid';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { FadeInView } from '../ui/FadeInView';
import { SegmentedControl } from '../ui/SegmentedControl';

import { generateSingleGame } from '@/core/loteria/generators';
import type { LotteryConfig } from '@/core/loteria/types';
import { validateSingleGameOptions } from '@/core/loteria/validators';
import { useTransientValue } from '@/hooks/useTransientValue';
import { copyToClipboard, formatSingleGame, shareText } from '@/services/sharing';
import { colors, lotteryAccent } from '@/theme';
import { EMPTY_SELECTION, toggleNumber, type SelectionTool } from '@/utils/selection';

const TOOL_OPTIONS = [
  { value: 'fixed', label: 'Fixar', icon: 'lock-closed' },
  { value: 'excluded', label: 'Excluir', icon: 'ban' },
] as const;

const TOOL_HINT: Record<SelectionTool, string> = {
  fixed: 'Dezenas fixas sempre entram no jogo. Toque para marcar ou desmarcar.',
  excluded: 'Dezenas excluídas nunca entram no jogo. Toque para marcar ou desmarcar.',
};

type Feedback = 'copied' | 'copyFailed' | 'shareFailed';

interface SingleGamePanelProps {
  lottery: LotteryConfig;
}

export function SingleGamePanel({ lottery }: SingleGamePanelProps) {
  const [selection, setSelection] = useState(EMPTY_SELECTION);
  const [tool, setTool] = useState<SelectionTool>('fixed');
  const [game, setGame] = useState<number[] | null>(null);
  const [generation, setGeneration] = useState(0);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [feedback, showFeedback] = useTransientValue<Feedback>();

  const accent = lotteryAccent[lottery.id];
  const validation = useMemo(
    () => validateSingleGameOptions(lottery, selection),
    [lottery, selection],
  );
  const errorMessage = !validation.ok ? validation.message : generationError;
  const hasSelection = selection.fixed.length > 0 || selection.excluded.length > 0;

  const handleGenerate = () => {
    if (!validation.ok) return;
    try {
      setGame(generateSingleGame(lottery, selection));
      setGeneration((value) => value + 1);
      setGenerationError(null);
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : 'Não foi possível gerar o jogo.');
    }
  };

  const handleCopy = async () => {
    if (!game) return;
    const ok = await copyToClipboard(formatSingleGame(lottery, game));
    showFeedback(ok ? 'copied' : 'copyFailed');
  };

  const handleShare = async () => {
    if (!game) return;
    const outcome = await shareText(formatSingleGame(lottery, game));
    if (outcome === 'error') showFeedback('shareFailed');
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
            <View style={styles.actions}>
              <Button
                label={feedback === 'copied' ? 'Copiado!' : 'Copiar'}
                icon={feedback === 'copied' ? 'checkmark' : 'copy-outline'}
                variant="secondary"
                style={styles.action}
                onPress={handleCopy}
              />
              <Button
                label="Compartilhar"
                icon="share-social-outline"
                variant="secondary"
                style={styles.action}
                onPress={handleShare}
              />
            </View>
            {(feedback === 'copyFailed' || feedback === 'shareFailed') && (
              <AppText variant="caption" color={colors.danger} accessibilityRole="alert">
                {feedback === 'copyFailed'
                  ? 'Não foi possível copiar o jogo.'
                  : 'Não foi possível compartilhar o jogo.'}
              </AppText>
            )}
          </Card>
        </FadeInView>
      )}

      <Card>
        <View style={styles.optionsHeader}>
          <AppText variant="subtitle">Dezenas fixas e excluídas</AppText>
          <AppText variant="caption" color={colors.gray}>
            Fixas: {selection.fixed.length} de {lottery.picksPerGame} · Excluídas:{' '}
            {selection.excluded.length}
          </AppText>
        </View>
        <SegmentedControl options={TOOL_OPTIONS} value={tool} onChange={setTool} />
        <AppText variant="caption" color={colors.gray} style={styles.hint}>
          {TOOL_HINT[tool]}
        </AppText>
        <NumberGrid
          lottery={lottery}
          selection={selection}
          onToggle={(value) => setSelection((current) => toggleNumber(current, tool, value))}
        />
        {hasSelection && (
          <Button
            label="Limpar seleção"
            variant="ghost"
            onPress={() => setSelection(EMPTY_SELECTION)}
          />
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 16 },
  generate: { gap: 8 },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  action: { flex: 1 },
  optionsHeader: { gap: 2, marginBottom: 12 },
  hint: { marginVertical: 10 },
});
