import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../ui/AppText';

import { useHistory } from '@/contexts/HistoryContext';
import { colors } from '@/theme';

/** Confirma que o resultado foi guardado em Meus jogos (ou avisa que não foi possível gravar). */
export function SavedNotice() {
  const { persistError } = useHistory();
  const color = persistError ? colors.danger : colors.success;
  return (
    <View style={styles.row}>
      <Ionicons
        name={persistError ? 'warning-outline' : 'checkmark-circle'}
        size={16}
        color={color}
      />
      <AppText
        variant="caption"
        color={color}
        accessibilityRole={persistError ? 'alert' : undefined}
      >
        {persistError
          ? 'Não foi possível salvar no aparelho. O jogo continua disponível nesta tela.'
          : 'Salvo em Meus jogos'}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
});
