import { Text, type TextProps } from 'react-native';

import { colors, textStyles, type TextVariant } from '@/theme';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
}

export function AppText({ variant = 'body', color = colors.white, style, ...rest }: AppTextProps) {
  return <Text {...rest} style={[textStyles[variant], { color }, style]} />;
}
