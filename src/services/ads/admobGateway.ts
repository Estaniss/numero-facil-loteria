import mobileAds, {
  AdEventType,
  InterstitialAd,
  RewardedAd,
  RewardedAdEventType,
} from 'react-native-google-mobile-ads';

import { getAdUnitIds } from './adUnits';
import type { AdEvent, AdsGateway, FullScreenAdHandle } from './types';

function wrapInterstitial(ad: InterstitialAd): FullScreenAdHandle {
  const types = {
    loaded: AdEventType.LOADED,
    closed: AdEventType.CLOSED,
    error: AdEventType.ERROR,
  } as const;
  return {
    get loaded() {
      return ad.loaded;
    },
    load: () => ad.load(),
    show: () => ad.show(),
    on: (event: AdEvent, listener) =>
      event === 'earnedReward' ? () => undefined : ad.addAdEventListener(types[event], listener),
  };
}

function wrapRewarded(ad: RewardedAd): FullScreenAdHandle {
  return {
    get loaded() {
      return ad.loaded;
    },
    load: () => ad.load(),
    show: () => ad.show(),
    on: (event: AdEvent, listener) => {
      switch (event) {
        case 'loaded':
          return ad.addAdEventListener(RewardedAdEventType.LOADED, listener);
        case 'earnedReward':
          return ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, listener);
        case 'closed':
          return ad.addAdEventListener(AdEventType.CLOSED, listener);
        default:
          return ad.addAdEventListener(AdEventType.ERROR, listener);
      }
    },
  };
}

/** Implementação real, sobre o react-native-google-mobile-ads. */
export const admobGateway: AdsGateway = {
  async initialize() {
    await mobileAds().initialize();
  },
  createInterstitial: () =>
    wrapInterstitial(InterstitialAd.createForAdRequest(getAdUnitIds().interstitial)),
  createRewarded: () => wrapRewarded(RewardedAd.createForAdRequest(getAdUnitIds().rewarded)),
};
