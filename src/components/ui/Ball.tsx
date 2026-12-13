import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatNumber } from '@/core/loteria/configs';
import { colors, fonts, mix, shadow } from '@/theme';

export type BallTone = 'gold' | 'accent' | 'muted' | 'danger';

interface BallProps {
  number?: number;
  /** Texto livre no lugar da dezena (ex.: contagem de dezenas ou inicial). */
  label?: string;
  size?: number;
  tone?: BallTone;
  accentColor?: string;
  /** Sem semântica de acessibilidade (o contêiner já descreve a dezena). */
  decorative?: boolean;
}

function palette(tone: BallTone, accentColor: string) {
  switch (tone) {
    case 'gold':
      return {
        gradient: [colors.goldLight, colors.gold, colors.goldDark] as const,
        text: colors.navy900,
        glow: colors.gold,
      };
    case 'accent':
      return {
        gradient: [
          mix(accentColor, '#FFFFFF', 0.35),
          accentColor,
          mix(accentColor, '#000000', 0.4),
        ] as const,
        text: colors.white,
        glow: accentColor,
      };
    case 'danger':
      return {
        gradient: ['#7A3A4D', '#4E2233', '#341624'] as const,
        text: '#FFB4B4',
        glow: '#000000',
      };
    default:
      return {
        gradient: [colors.navy600, colors.navy700, colors.navy800] as const,
        text: colors.gray,
        glow: colors.navy900,
      };
  }
}

/** Bola numerada: elemento central da identidade visual do app. */
export const Ball = memo(function Ball({
  number,
  label,
  size = 44,
  tone = 'gold',
  accentColor = colors.gold,
  decorative = false,
}: BallProps) {
  const { gradient, text, glow } = palette(tone, accentColor);
  const content = label ?? (number === undefined ? '' : formatNumber(number));
  const accessibilityLabel = number === undefined ? undefined : `Dezena ${formatNumber(number)}`;

  return (
    <View
      accessible={accessibilityLabel !== undefined}
      accessibilityLabel={accessibilityLabel}
      style={[
        { width: size, height: size, borderRadius: size / 2, backgroundColor: gradient[1] },
        shadow(glow, Math.max(3, Math.round(size / 8))),
      ]}
    >
      <LinearGradient
        colors={gradient}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={[styles.fill, { borderRadius: size / 2 }]}
      >
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: size * 0.1,
            left: size * 0.16,
            width: size * 0.42,
            height: size * 0.24,
            borderRadius: size,
            backgroundColor: 'rgba(255,255,255,0.32)',
            transform: [{ rotate: '-28deg' }],
          }}
        />
        {content !== '' && (
          <Text
            allowFontScaling={false}
            style={{
              color: text,
              fontFamily: fonts.bold,
              fontSize: size * 0.4,
              includeFontPadding: false,
            }}
          >
            {content}
          </Text>
        )}
      </LinearGradient>
    </View>
  );
});

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.35)',
  },
});
