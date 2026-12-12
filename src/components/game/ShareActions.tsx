import { StyleSheet, View } from 'react-native';

import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';

import { useTelemetry } from '@/contexts/TelemetryContext';
import type { LotteryId } from '@/core/loteria/types';
import { useTransientValue } from '@/hooks/useTransientValue';
import { copyToClipboard, shareText } from '@/services/sharing';
import type { TelemetryMode } from '@/services/telemetry';
import { colors } from '@/theme';

type Feedback = 'copied' | 'copyFailed' | 'shareFailed';

interface ShareActionsProps {
  /** Texto já formatado do jogo ou do fechamento. */
  text: string;
  /** Dados do evento de analytics "jogo compartilhado". */
  lottery: LotteryId;
  mode: TelemetryMode;
}

export function ShareActions({ text, lottery, mode }: ShareActionsProps) {
  const { track } = useTelemetry();
  const [feedback, showFeedback] = useTransientValue<Feedback>();

  const handleCopy = async () => {
    showFeedback((await copyToClipboard(text)) ? 'copied' : 'copyFailed');
  };

  const handleShare = async () => {
    const outcome = await shareText(text);
    if (outcome === 'error') showFeedback('shareFailed');
    else if (outcome === 'shared') track({ name: 'game_shared', lottery, mode });
  };

  return (
    <View style={styles.root}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8, marginTop: 16 },
  actions: { flexDirection: 'row', gap: 10 },
  action: { flex: 1 },
});
