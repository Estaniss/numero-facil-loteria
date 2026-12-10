import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { useAds } from '@/contexts/AdsContext';
import { getAdUnitIds } from '@/services/ads';
import { colors } from '@/theme';

const RETRY_AFTER_MS = 60_000;

/**
 * Banner adaptativo fixo acima da barra de abas. Não ocupa espaço enquanto não carrega
 * e some se falhar (por exemplo, sem internet); tenta de novo depois de 1 minuto.
 */
export function AdBanner() {
  const { ready } = useAds();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!failed) return;
    const timer = setTimeout(() => {
      setFailed(false);
      setAttempt((value) => value + 1);
    }, RETRY_AFTER_MS);
    return () => clearTimeout(timer);
  }, [failed]);

  if (!ready || failed) return null;

  return (
    <View style={[styles.wrap, loaded && styles.wrapLoaded]}>
      <BannerAd
        key={attempt}
        unitId={getAdUnitIds().banner}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={() => {
          setLoaded(false);
          setFailed(true);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', backgroundColor: colors.navy900 },
  wrapLoaded: { borderTopWidth: 1, borderTopColor: colors.border },
});
