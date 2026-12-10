import { BottomTabBar, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { View } from 'react-native';

import { AdBanner } from './AdBanner';

/** Barra de abas com o banner logo acima (a barra continua cuidando da área segura inferior). */
export function AdTabBar(props: BottomTabBarProps) {
  return (
    <View>
      <AdBanner />
      <BottomTabBar {...props} />
    </View>
  );
}
