import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { ClosureResultCard } from '@/components/game/ClosureResultCard';
import { GameBalls } from '@/components/game/GameBalls';
import { ShareActions } from '@/components/game/ShareActions';
import { modeLabel } from '@/components/history';
import { AppText, Button, Card, EmptyState, Screen } from '@/components/ui';
import { useHistory } from '@/contexts/HistoryContext';
import { LOTTERIES } from '@/core/loteria/configs';
import { formatSingleGame } from '@/services/sharing';
import type { SavedGame } from '@/services/storage';
import { colors, lotteryAccent } from '@/theme';
import { formatDateTime } from '@/utils/format';

function BackButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Voltar"
      hitSlop={10}
      onPress={() => router.back()}
      style={styles.back}
    >
      <Ionicons name="chevron-back" size={24} color={colors.white} />
    </Pressable>
  );
}

function SavedGameContent({ entry }: { entry: SavedGame }) {
  const lottery = LOTTERIES[entry.lottery];
  const accent = lotteryAccent[entry.lottery];

  if (entry.mode === 'closure') {
    return (
      <ClosureResultCard
        lottery={lottery}
        result={{ ...entry.closure, games: entry.games }}
        fixed={entry.fixed}
      />
    );
  }
  const game = entry.games[0];
  return (
    <Card borderColor={accent}>
      <GameBalls numbers={game} />
      <ShareActions text={formatSingleGame(lottery, game)} lottery={entry.lottery} mode="single" />
    </Card>
  );
}

export default function SavedGameScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { entries, status, remove } = useHistory();
  const entry = entries.find((item) => item.id === id);

  const confirmDelete = () => {
    if (!entry) return;
    Alert.alert('Excluir jogo', 'Este jogo será removido do histórico.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          remove(entry.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen>
      <BackButton />
      {!entry && status === 'loading' && <ActivityIndicator color={colors.gold} />}
      {!entry && status !== 'loading' && (
        <Card>
          <EmptyState
            icon="search-outline"
            title="Jogo não encontrado"
            description="Ele pode ter sido excluído."
          />
          <Button label="Voltar" variant="secondary" onPress={() => router.back()} />
        </Card>
      )}
      {entry && (
        <>
          <View style={styles.header}>
            <AppText variant="title" color={lotteryAccent[entry.lottery]}>
              {LOTTERIES[entry.lottery].name}
            </AppText>
            <AppText variant="body" color={colors.gray}>
              {modeLabel(entry)} · {formatDateTime(entry.createdAt)}
            </AppText>
          </View>
          <SavedGameContent entry={entry} />
          <Button
            label="Excluir jogo"
            icon="trash-outline"
            variant="danger"
            onPress={confirmDelete}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.navy700,
    marginLeft: -4,
  },
  header: { gap: 2 },
});
