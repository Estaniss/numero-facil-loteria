import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';

import { HistoryCard } from '@/components/history';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  FadeInView,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { useHistory } from '@/contexts/HistoryContext';
import { colors } from '@/theme';
import { openSavedGame } from '@/utils/navigation';

/** Quantos jogos aparecem por vez (cada cartão tem várias bolas; evita montar centenas de uma só vez). */
const PAGE_SIZE = 20;

export default function MyGamesScreen() {
  const { entries, status, persistError, clear, reload } = useHistory();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const remaining = entries.length - visibleCount;

  const confirmClear = () =>
    Alert.alert(
      'Limpar histórico',
      `Excluir os ${entries.length} jogos salvos? Essa ação não pode ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Excluir tudo', style: 'destructive', onPress: clear },
      ],
    );

  return (
    <Screen>
      <SectionHeader title="Meus jogos" caption="Jogos salvos neste aparelho." />

      {persistError && (
        <AppText variant="caption" color={colors.danger} accessibilityRole="alert">
          Não foi possível gravar as últimas alterações no aparelho.
        </AppText>
      )}

      {status === 'loading' && (
        <View style={styles.center} accessibilityLabel="Carregando jogos salvos">
          <ActivityIndicator color={colors.gold} />
        </View>
      )}

      {status === 'error' && entries.length === 0 && (
        <Card>
          <EmptyState
            icon="warning-outline"
            title="Não foi possível ler os jogos salvos"
            description="Seus jogos continuam no aparelho. Tente novamente."
          />
          <Button label="Tentar novamente" variant="secondary" onPress={reload} />
        </Card>
      )}

      {status === 'ready' && entries.length === 0 && (
        <Card>
          <EmptyState
            icon="albums-outline"
            title="Nenhum jogo salvo ainda"
            description="Os jogos que você gerar ficam guardados aqui, mesmo sem internet."
          />
        </Card>
      )}

      {entries.length > 0 && (
        <FadeInView style={styles.list}>
          {entries.slice(0, visibleCount).map((entry) => (
            <HistoryCard key={entry.id} entry={entry} onOpen={openSavedGame} />
          ))}
          {remaining > 0 && (
            <Button
              label={`Mostrar mais (${remaining} restantes)`}
              variant="secondary"
              onPress={() => setVisibleCount((count) => count + PAGE_SIZE)}
            />
          )}
          <Button label="Limpar histórico" variant="danger" onPress={confirmClear} />
        </FadeInView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { paddingVertical: 32, alignItems: 'center' },
  list: { gap: 14 },
});
