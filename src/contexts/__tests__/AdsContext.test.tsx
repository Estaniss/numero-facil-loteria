import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { AdsProvider, useAds } from '../AdsContext';

import { INTERSTITIAL_EVERY_N_CLOSURES, UNLOCK_DURATION_MS } from '@/services/ads';
import { FakeGateway } from '@/test-utils/fakeAds';

type Api = ReturnType<typeof useAds>;

function setup(gateway: FakeGateway, now: () => number = Date.now) {
  const ref: { current: Api | null } = { current: null };
  function Probe() {
    const api = useAds();
    ref.current = api;
    return (
      <Text>{`ready=${api.ready};unlocked=${api.largeClosureUnlocked};expires=${api.unlockExpiresAt}`}</Text>
    );
  }
  render(
    <AdsProvider gateway={gateway} now={now}>
      <Probe />
    </AdsProvider>,
  );
  return ref as { current: Api };
}

const flush = async () => {
  await act(async () => {
    await new Promise<void>((resolve) => setImmediate(resolve));
  });
};

/** Percorre um anúncio recompensado: carregado, assistido até o fim e fechado. */
async function watchRewarded(gateway: FakeGateway, api: { current: Api }, earn: boolean) {
  let outcome: string | undefined;
  await act(async () => {
    api.current.requestLargeClosureUnlock().then((value) => (outcome = value));
    await new Promise<void>((resolve) => setImmediate(resolve));
  });
  const ad = gateway.rewardeds[0];
  await act(async () => {
    if (!ad.loaded) ad.finishLoading();
    await new Promise<void>((resolve) => setImmediate(resolve));
    if (earn) ad.emit('earnedReward');
    ad.emit('closed');
    await new Promise<void>((resolve) => setImmediate(resolve));
  });
  return outcome;
}

describe('AdsProvider', () => {
  afterEach(() => jest.useRealTimers());

  it('inicializa o SDK e pré-carrega os anúncios', async () => {
    const gateway = new FakeGateway();
    const api = setup(gateway);
    expect(api.current.ready).toBe(false);
    await flush();
    expect(api.current.ready).toBe(true);
    expect(gateway.interstitials).toHaveLength(1);
    expect(gateway.rewardeds).toHaveLength(1);
  });

  it('sem SDK o app segue: nada pronto e pedido de liberação volta como indisponível', async () => {
    const gateway = new FakeGateway();
    gateway.initializeError = new Error('sem Google Play Services');
    const api = setup(gateway);
    await flush();
    expect(api.current.ready).toBe(false);
    await expect(api.current.requestLargeClosureUnlock()).resolves.toBe('unavailable');
    expect(() => api.current.notifyClosureGenerated()).not.toThrow();
    expect(gateway.rewardeds).toHaveLength(0);
  });

  it('libera fechamentos maiores só depois da recompensa confirmada e por tempo limitado', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] });
    let now = 1_000_000;
    const gateway = new FakeGateway();
    const api = setup(gateway, () => now);
    await flush();
    expect(api.current.largeClosureUnlocked).toBe(false);

    expect(await watchRewarded(gateway, api, true)).toBe('granted');
    expect(api.current.largeClosureUnlocked).toBe(true);
    expect(api.current.unlockExpiresAt).toBe(1_000_000 + UNLOCK_DURATION_MS);

    now += UNLOCK_DURATION_MS;
    await act(async () => {
      jest.advanceTimersByTime(UNLOCK_DURATION_MS);
    });
    expect(api.current.largeClosureUnlocked).toBe(false);
    expect(api.current.unlockExpiresAt).toBeNull();
  });

  it('fechar o anúncio sem a recompensa não libera nada', async () => {
    const gateway = new FakeGateway();
    const api = setup(gateway);
    await flush();
    expect(await watchRewarded(gateway, api, false)).toBe('dismissed');
    expect(api.current.largeClosureUnlocked).toBe(false);
  });

  it('mostra o intersticial após N fechamentos', async () => {
    const gateway = new FakeGateway();
    const api = setup(gateway);
    await flush();
    gateway.interstitials[0].finishLoading();
    act(() => {
      for (let i = 0; i < INTERSTITIAL_EVERY_N_CLOSURES; i++) api.current.notifyClosureGenerated();
    });
    expect(gateway.interstitials[0].showCalls).toBe(1);
  });

  it('o anúncio recompensado adia o próximo intersticial', async () => {
    const gateway = new FakeGateway();
    const api = setup(gateway);
    await flush();
    gateway.interstitials[0].finishLoading();
    expect(await watchRewarded(gateway, api, true)).toBe('granted');
    act(() => {
      for (let i = 0; i < INTERSTITIAL_EVERY_N_CLOSURES; i++) api.current.notifyClosureGenerated();
    });
    expect(gateway.interstitials[0].showCalls).toBe(0);
  });

  it('sem provider, o contexto é inerte e nunca bloqueia', async () => {
    let value: Api | null = null;
    function Probe() {
      value = useAds();
      return null;
    }
    render(<Probe />);
    expect(value!.largeClosureUnlocked).toBe(true);
    expect(value!.ready).toBe(false);
    await expect(value!.requestLargeClosureUnlock()).resolves.toBe('unavailable');
    expect(screen.toJSON()).toBeNull();
  });
});
