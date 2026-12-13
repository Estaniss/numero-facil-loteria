import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';

import { AdTabBar } from '@/components/ads';
import { colors, fonts } from '@/theme';

type IconName = keyof typeof Ionicons.glyphMap;

function tabIcon(focused: IconName, idle: IconName) {
  // eslint-disable-next-line react/display-name
  return ({
    color,
    size,
    focused: isFocused,
  }: {
    color: string;
    size: number;
    focused: boolean;
  }) => <Ionicons name={isFocused ? focused : idle} size={size} color={color} />;
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <AdTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.grayDim,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
        tabBarStyle: {
          backgroundColor: colors.navy900,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Início', tabBarIcon: tabIcon('home', 'home-outline') }}
      />
      <Tabs.Screen
        name="gerar"
        options={{ title: 'Gerar', tabBarIcon: tabIcon('sparkles', 'sparkles-outline') }}
      />
      <Tabs.Screen
        name="meus-jogos"
        options={{ title: 'Meus jogos', tabBarIcon: tabIcon('albums', 'albums-outline') }}
      />
      <Tabs.Screen
        name="sobre"
        options={{
          title: 'Sobre',
          tabBarIcon: tabIcon('information-circle', 'information-circle-outline'),
        }}
      />
    </Tabs>
  );
}
