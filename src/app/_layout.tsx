import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AdsProvider } from '@/contexts/AdsContext';
import { HistoryProvider } from '@/contexts/HistoryContext';
import { TelemetryProvider } from '@/contexts/TelemetryContext';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsLoaded, fontError]);

  // Falha ao carregar a fonte não pode impedir o uso do app: segue com a fonte do sistema.
  if (!fontsLoaded && !fontError) return null;

  return (
    <TelemetryProvider>
      <ErrorBoundary>
        <HistoryProvider>
          <AdsProvider>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.navy900 },
              }}
            />
          </AdsProvider>
        </HistoryProvider>
      </ErrorBoundary>
    </TelemetryProvider>
  );
}
