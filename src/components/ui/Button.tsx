import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppText } from './AppText';

import { usePressScale } from '@/hooks/usePressScale';
import { colors, radius, shadow } from '@/theme';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  style,
}: ButtonProps) {
  const { scale, onPressIn, onPressOut } = usePressScale();
  const inactive = disabled || loading;
  const textColor =
    variant === 'primary'
      ? colors.navy900
      : variant === 'ghost'
        ? colors.gold
        : variant === 'danger'
          ? colors.danger
          : colors.white;

  const handlePress = () => {
    if (inactive) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    onPress();
  };

  const content = (
    <View style={styles.row}>
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={20} color={textColor} />}
          <AppText variant="subtitle" color={textColor}>
            {label}
          </AppText>
        </>
      )}
    </View>
  );

  return (
    <Animated.View style={[{ transform: [{ scale }] }, inactive && styles.inactive, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: inactive, busy: loading }}
        onPress={handlePress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
      >
        {variant === 'primary' ? (
          <LinearGradient
            colors={[colors.goldLight, colors.gold, colors.goldDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.base, shadow(colors.gold, 8)]}
          >
            {content}
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.base,
              variant === 'secondary' && styles.secondary,
              variant === 'danger' && styles.danger,
            ]}
          >
            {content}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 54,
    borderRadius: radius.md,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: {
    backgroundColor: colors.navy700,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  danger: {
    borderWidth: 1,
    borderColor: 'rgba(255,107,107,0.5)',
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  inactive: { opacity: 0.45 },
});
