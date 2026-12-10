import Constants from 'expo-constants';
import { TestIds } from 'react-native-google-mobile-ads';

export interface AdUnitIds {
  banner: string;
  interstitial: string;
  rewarded: string;
}

interface AdmobExtra {
  banner?: string;
  interstitial?: string;
  rewarded?: string;
}

/**
 * IDs dos blocos de anúncio. Em desenvolvimento, sempre os IDs de teste do Google.
 * Em produção, vêm de `expo.extra.admob` no app.json; o que não estiver configurado
 * continua usando o ID de teste (nunca um valor vazio ou inventado).
 */
export function getAdUnitIds(): AdUnitIds {
  const extra = (Constants.expoConfig?.extra?.admob ?? {}) as AdmobExtra;
  const configured = __DEV__ ? {} : extra;
  return {
    banner: configured.banner || TestIds.BANNER,
    interstitial: configured.interstitial || TestIds.INTERSTITIAL,
    rewarded: configured.rewarded || TestIds.REWARDED,
  };
}
