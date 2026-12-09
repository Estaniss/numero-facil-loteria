import { LinearGradient } from 'expo-linear-gradient';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppText } from '../ui/AppText';
import { Ball } from '../ui/Ball';

import { formatNumber } from '@/core/loteria/configs';
import type { LotteryConfig } from '@/core/loteria/types';
import { usePressScale } from '@/hooks/usePressScale';
import { colors, lotteryAccent, mix, radius, shadow } from '@/theme';

interface LotteryCardProps {
  lottery: LotteryConfig;
  onPress: () => void;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function LotteryCard({ lottery, onPress, selected = false, style }: LotteryCardProps) {
  const accent = lotteryAccent[lottery.id];
  const { scale, onPressIn, onPressOut } = usePressScale(0.96);

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={lottery.name}
        accessibilityState={{ selected }}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
      >
        <LinearGradient
          colors={[mix(accent, colors.navy900, selected ? 0.55 : 0.78), colors.navy800]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.card,
            { borderColor: selected ? accent : colors.border },
            selected && shadow(accent, 8),
          ]}
        >
          <Ball label={String(lottery.picksPerGame)} size={40} tone="accent" accentColor={accent} />
          <View style={styles.text}>
            <AppText variant="subtitle" numberOfLines={1}>
              {lottery.name}
            </AppText>
            <AppText variant="caption" color={colors.gray}>
              {lottery.picksPerGame} dezenas · {formatNumber(lottery.minNumber)}–
              {formatNumber(lottery.maxNumber)}
            </AppText>
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: 14,
    gap: 12,
    minHeight: 112,
    justifyContent: 'space-between',
  },
  text: { gap: 2 },
});
