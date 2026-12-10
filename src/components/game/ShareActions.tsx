import { StyleSheet, View } from 'react-native';

import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';

import { useTransientValue } from '@/hooks/useTransientValue';
import { copyToClipboard, shareText } from '@/services/sharing';
import { colors } from '@/theme';

type Feedback = 'copied' | 'copyFailed' | 'shareFailed';

interface ShareActionsProps {
  /** Texto já formatado do jogo ou do fechamento. */
  text: string;
}

export function ShareActions({ text }: ShareActionsProps) {
  const [feedback, showFeedback] = useTransientValue<Feedback>();

  const handleCopy = async () => {
    showFeedback((await copyToClipboard(text)) ? 'copied' : 'copyFailed');
  };

  const handleShare = async () => {
    if ((await shareText(text)) === 'error') showFeedback('shareFailed');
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
