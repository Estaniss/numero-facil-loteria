import { View } from 'react-native';

import { AppText } from './AppText';

import { colors } from '@/theme';

interface SectionHeaderProps {
  title: string;
  caption?: string;
}

export function SectionHeader({ title, caption }: SectionHeaderProps) {
  return (
    <View style={{ gap: 2 }}>
      <AppText variant="title" accessibilityRole="header">
        {title}
      </AppText>
      {caption && (
        <AppText variant="body" color={colors.gray}>
          {caption}
        </AppText>
      )}
    </View>
  );
}
