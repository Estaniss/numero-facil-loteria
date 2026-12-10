import {
  FREE_CLOSURE_GAMES,
  INTERSTITIAL_EVERY_N_CLOSURES,
  INTERSTITIAL_MIN_INTERVAL_MS,
  shouldShowInterstitial,
} from '../adPolicy';

describe('shouldShowInterstitial', () => {
  const now = 10_000_000;

  it('só depois de N fechamentos', () => {
    for (let n = 0; n < INTERSTITIAL_EVERY_N_CLOSURES; n++) {
      expect(shouldShowInterstitial({ closuresSinceLastAd: n, lastAdShownAt: null }, now)).toBe(
        false,
      );
    }
    expect(
      shouldShowInterstitial(
        { closuresSinceLastAd: INTERSTITIAL_EVERY_N_CLOSURES, lastAdShownAt: null },
        now,
      ),
    ).toBe(true);
  });

  it('respeita o intervalo mínimo desde o último anúncio', () => {
    const state = {
      closuresSinceLastAd: 10,
      lastAdShownAt: now - INTERSTITIAL_MIN_INTERVAL_MS + 1,
    };
    expect(shouldShowInterstitial(state, now)).toBe(false);
    expect(
      shouldShowInterstitial({ ...state, lastAdShownAt: now - INTERSTITIAL_MIN_INTERVAL_MS }, now),
    ).toBe(true);
  });

  it('o limite gratuito é de 5 jogos (spec)', () => {
    expect(FREE_CLOSURE_GAMES).toBe(5);
  });
});
