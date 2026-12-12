import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BalanceMeter } from './BalanceMeter';
import { FrequencyGrid } from './FrequencyGrid';
import { GameBalls } from './GameBalls';
import { SetProbabilityCard } from './SetProbabilityCard';
import { ShareActions } from './ShareActions';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

import type { ClosureResult, LotteryConfig } from '@/core/loteria/types';
import { formatClosure } from '@/services/sharing';
import { colors, lotteryAccent } from '@/theme';

const INITIAL_VISIBLE_GAMES = 10;

interface ClosureResultCardProps {
  lottery: LotteryConfig;
  result: ClosureResult;
  fixed: readonly number[];
}

function ballSize(picks: number): number {
  if (picks <= 15) return 28;
  if (picks <= 25) return 26;
  return 22;
}

export function ClosureResultCard({ lottery, result, fixed }: ClosureResultCardProps) {
  const [showAll, setShowAll] = useState(false);
  const accent = lotteryAccent[lottery.id];
  const total = result.games.length;
  const visible = showAll ? result.games : result.games.slice(0, INITIAL_VISIBLE_GAMES);

  return (
    <View style={styles.root}>
      <Card borderColor={accent}>
        <View style={styles.header}>
          <AppText variant="label" color={accent}>
            Seu fechamento
          </AppText>
          <AppText variant="caption" color={colors.gray}>
            {total} {total === 1 ? 'jogo' : 'jogos'} · pool de {result.pool.length} dezenas
          </AppText>
        </View>

        <View style={styles.games}>
          {visible.map((game, index) => (
            <View key={game.join('-')} style={styles.game}>
              <AppText variant="caption" color={colors.gray}>
                Jogo {index + 1}
              </AppText>
              <GameBalls
                numbers={game}
                size={ballSize(lottery.picksPerGame)}
                tone="accent"
                accentColor={accent}
                highlight={fixed}
                label={`Jogo ${index + 1}`}
              />
            </View>
          ))}
        </View>

        {total > INITIAL_VISIBLE_GAMES && (
          <Button
            label={showAll ? 'Mostrar menos' : `Mostrar todos os ${total} jogos`}
            variant="ghost"
            onPress={() => setShowAll((value) => !value)}
          />
        )}

        <ShareActions
          text={formatClosure(lottery, result, fixed)}
          lottery={lottery.id}
          mode="closure"
        />
      </Card>

      <Card>
        <AppText variant="subtitle" style={styles.title}>
          Equilíbrio do fechamento
        </AppText>
        <BalanceMeter balance={result.balance} />
        <AppText variant="subtitle" style={styles.titleSpaced}>
          Frequência de cada dezena
        </AppText>
        <FrequencyGrid frequencies={result.frequencies} fixed={fixed} accentColor={accent} />
        <AppText variant="caption" color={colors.grayDim} style={styles.note}>
          O fechamento organiza a distribuição das dezenas entre os jogos. Ele não garante premiação
          nem aumenta a chance de um jogo ser sorteado.
        </AppText>
      </Card>

      <SetProbabilityCard lottery={lottery} games={result.games} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  games: { gap: 14 },
  game: { gap: 6, alignItems: 'center' },
  title: { marginBottom: 12 },
  titleSpaced: { marginTop: 20, marginBottom: 12 },
  note: { marginTop: 16 },
});
