import * as sdk from 'react-native-google-mobile-ads';

import { admobGateway } from '../admobGateway';
import type { AdEvent } from '../types';

type Listener = () => void;

function fakeSdkAd() {
  const listeners = new Map<string, Listener>();
  return {
    loaded: true,
    load: jest.fn(),
    show: jest.fn(() => Promise.resolve()),
    addAdEventListener: jest.fn((type: string, listener: Listener) => {
      listeners.set(type, listener);
      return () => listeners.delete(type);
    }),
    fire: (type: string) => listeners.get(type)?.(),
    has: (type: string) => listeners.has(type),
  };
}

describe('admobGateway', () => {
  it('inicializa o SDK', async () => {
    await expect(admobGateway.initialize()).resolves.toBeUndefined();
  });

  it('mapeia os eventos do anúncio recompensado e usa o ID de teste', () => {
    const sdkAd = fakeSdkAd();
    (sdk.RewardedAd.createForAdRequest as jest.Mock).mockReturnValueOnce(sdkAd);
    const handle = admobGateway.createRewarded();
    expect(sdk.RewardedAd.createForAdRequest).toHaveBeenLastCalledWith(sdk.TestIds.REWARDED);

    const seen: AdEvent[] = [];
    (['loaded', 'earnedReward', 'closed', 'error'] as AdEvent[]).forEach((event) =>
      handle.on(event, () => seen.push(event)),
    );
    sdkAd.fire(sdk.RewardedAdEventType.LOADED);
    sdkAd.fire(sdk.RewardedAdEventType.EARNED_REWARD);
    sdkAd.fire(sdk.AdEventType.CLOSED);
    sdkAd.fire(sdk.AdEventType.ERROR);
    expect(seen).toEqual(['loaded', 'earnedReward', 'closed', 'error']);

    expect(handle.loaded).toBe(true);
    handle.load();
    handle.show().catch(() => undefined);
    expect(sdkAd.load).toHaveBeenCalled();
    expect(sdkAd.show).toHaveBeenCalled();
  });

  it('mapeia os eventos do intersticial e ignora "earnedReward"', () => {
    const sdkAd = fakeSdkAd();
    (sdk.InterstitialAd.createForAdRequest as jest.Mock).mockReturnValueOnce(sdkAd);
    const handle = admobGateway.createInterstitial();
    expect(sdk.InterstitialAd.createForAdRequest).toHaveBeenLastCalledWith(
      sdk.TestIds.INTERSTITIAL,
    );

    const seen: AdEvent[] = [];
    (['loaded', 'closed', 'error'] as AdEvent[]).forEach((event) =>
      handle.on(event, () => seen.push(event)),
    );
    const off = handle.on('earnedReward', () => seen.push('earnedReward'));
    expect(sdkAd.has(sdk.RewardedAdEventType.EARNED_REWARD)).toBe(false);
    off();

    sdkAd.fire(sdk.AdEventType.LOADED);
    sdkAd.fire(sdk.AdEventType.CLOSED);
    sdkAd.fire(sdk.AdEventType.ERROR);
    expect(seen).toEqual(['loaded', 'closed', 'error']);
  });
});
