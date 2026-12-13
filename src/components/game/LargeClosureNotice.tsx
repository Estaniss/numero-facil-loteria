import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../ui/AppText';

import { useAds } from '@/contexts/AdsContext';
import { FREE_CLOSURE_GAMES, UNLOCK_DURATION_MS } from '@/services/ads';
import { colors } from '@/theme';
import { formatClock } from '@/utils/format';

interface LargeClosureNoticeProps {
  gamesCount: number;
}

/** Explica a regra de "até 5 jogos grátis" quando o fechamento passa do limite gratuito. */
export function LargeClosureNotice({ gamesCount }: LargeClosureNoticeProps) {
  const { largeClosureUnlocked, unlockExpiresAt } = useAds();
  if (gamesCount <= FREE_CLOSURE_GAMES) return null;

  const unlockedByAd = largeClosureUnlocked && unlockExpiresAt !== null;
  const minutes = Math.round(UNLOCK_DURATION_MS / 60000);

  return (
    <View style={styles.row}>
      <Ionicons
        name={unlockedByAd ? 'lock-open-outline' : 'lock-closed-outline'}
        size={18}
        color={unlockedByAd ? colors.success : colors.gold}
      />
      <AppText variant="caption" color={colors.gray} style={styles.text}>
        {unlockedByAd
          ? `Fechamentos maiores liberados até ${formatClock(unlockExpiresAt)}.`
          : `Acima de ${FREE_CLOSURE_GAMES} jogos: assista a um anúncio curto para liberar fechamentos maiores por ${minutes} minutos.`}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 14 },
  text: { flex: 1 },
});
