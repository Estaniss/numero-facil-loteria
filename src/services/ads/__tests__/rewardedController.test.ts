import { RewardedController } from '../rewardedController';

import { FakeGateway } from '@/test-utils/fakeAds';

function setup(waitMs = 5000) {
  const gateway = new FakeGateway();
  const controller = new RewardedController(gateway, waitMs);
  return { gateway, controller };
}

const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

describe('RewardedController', () => {
  afterEach(() => jest.useRealTimers());

  it('concede a recompensa só depois do evento do SDK e do fechamento', async () => {
    const { gateway, controller } = setup();
    controller.preload();
    const ad = gateway.lastRewarded;
    ad.finishLoading();

    let outcome: string | null = null;
    const request = controller.request().then((value) => (outcome = value));
    await flush();
    expect(ad.showCalls).toBe(1);
    expect(outcome).toBeNull(); // ainda assistindo

    ad.emit('earnedReward');
    await flush();
    expect(outcome).toBeNull(); // recompensa confirmada, mas o anúncio ainda não fechou

    ad.emit('closed');
    await request;
    expect(outcome).toBe('granted');
    expect(gateway.rewardeds).toHaveLength(2); // pré-carrega o próximo
  });

  it('fechar sem ganhar a recompensa resulta em "dismissed"', async () => {
    const { gateway, controller } = setup();
    controller.preload();
    gateway.lastRewarded.finishLoading();
    const request = controller.request();
    await flush();
    gateway.rewardeds[0].emit('closed');
    await expect(request).resolves.toBe('dismissed');
  });

  it('pede o anúncio se ainda não houver um e espera o carregamento', async () => {
    const { gateway, controller } = setup();
    const request = controller.request();
    await flush();
    expect(gateway.rewardeds).toHaveLength(1);
    gateway.lastRewarded.finishLoading();
    await flush();
    expect(gateway.rewardeds[0].showCalls).toBe(1);
    gateway.rewardeds[0].emit('earnedReward');
    gateway.rewardeds[0].emit('closed');
    await expect(request).resolves.toBe('granted');
  });

  it('indisponível quando o carregamento falha', async () => {
    const { gateway, controller } = setup();
    const request = controller.request();
    await flush();
    gateway.lastRewarded.emit('error');
    await expect(request).resolves.toBe('unavailable');
  });

  it('indisponível quando o anúncio demora mais que o tempo de espera', async () => {
    jest.useFakeTimers();
    const { controller } = setup(5000);
    const request = controller.request();
    await jest.advanceTimersByTimeAsync(5000);
    await expect(request).resolves.toBe('unavailable');
  });

  it('indisponível quando a exibição falha ou o SDK não cria o anúncio', async () => {
    const { gateway, controller } = setup();
    controller.preload();
    gateway.lastRewarded.finishLoading();
    gateway.lastRewarded.showError = new Error('falha');
    await expect(controller.request()).resolves.toBe('unavailable');

    gateway.createRewarded = () => {
      throw new Error('sdk fora do ar');
    };
    jest.useFakeTimers();
    const request = controller.request();
    await jest.advanceTimersByTimeAsync(5000);
    await expect(request).resolves.toBe('unavailable');
  });

  it('erro durante a exibição depois de ganhar a recompensa ainda concede', async () => {
    const { gateway, controller } = setup();
    controller.preload();
    gateway.lastRewarded.finishLoading();
    const request = controller.request();
    await flush();
    gateway.rewardeds[0].emit('earnedReward');
    gateway.rewardeds[0].emit('error');
    await expect(request).resolves.toBe('granted');
  });

  it('chamadas simultâneas compartilham o mesmo anúncio e resultado', async () => {
    const { gateway, controller } = setup();
    controller.preload();
    gateway.lastRewarded.finishLoading();
    const a = controller.request();
    const b = controller.request();
    expect(a).toBe(b);
    await flush();
    expect(gateway.rewardeds[0].showCalls).toBe(1);
    gateway.rewardeds[0].emit('closed');
    await a;
  });
});
