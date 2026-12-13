import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { GameBalls } from '../game/GameBalls';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';

import { LOTTERIES } from '@/core/loteria/configs';
import type { SavedGame } from '@/services/storage';
import { colors, lotteryAccent } from '@/theme';
import { formatDateTime } from '@/utils/format';

interface HistoryCardProps {
  entry: SavedGame;
  /** Estável entre renderizações (ex.: uma função de módulo), para o cartão não renderizar de novo. */
  onOpen: (id: string) => void;
}

export function modeLabel(entry: SavedGame): string {
  if (entry.mode === 'single') return 'Jogo avulso';
  return `Fechamento · ${entry.gamesCount} ${entry.gamesCount === 1 ? 'jogo' : 'jogos'}`;
}

/** Resumo de um jogo salvo; toque para abrir os detalhes. */
export const HistoryCard = memo(function HistoryCard({ entry, onOpen }: HistoryCardProps) {
  const lottery = LOTTERIES[entry.lottery];
  const accent = lotteryAccent[entry.lottery];
  const date = formatDateTime(entry.createdAt);
  const mode = modeLabel(entry);
  const showBalls = entry.mode === 'single' && entry.games[0].length <= 15;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${lottery.name}, ${mode}, ${date}`}
      onPress={() => onOpen(entry.id)}
    >
      <Card borderColor={accent}>
        <View style={styles.header}>
          <View style={styles.title}>
            <AppText variant="subtitle" color={accent}>
              {lottery.name}
            </AppText>
            <AppText variant="caption" color={colors.gray}>
              {mode}
            </AppText>
          </View>
          <View style={styles.meta}>
            <AppText variant="caption" color={colors.grayDim}>
              {date}
            </AppText>
            <Ionicons name="chevron-forward" size={18} color={colors.grayDim} />
          </View>
        </View>
        {showBalls ? (
          <View style={styles.preview}>
            <GameBalls numbers={entry.games[0]} size={26} tone="accent" accentColor={accent} />
          </View>
        ) : (
          <AppText variant="body" color={colors.gray} style={styles.preview}>
            {entry.mode === 'closure'
              ? `Pool de ${entry.closure.pool.length} dezenas`
              : `${entry.games[0].length} dezenas`}
          </AppText>
        )}
      </Card>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { gap: 2, flexShrink: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  preview: { marginTop: 12 },
});
