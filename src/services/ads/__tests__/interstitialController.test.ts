import { INTERSTITIAL_EVERY_N_CLOSURES, INTERSTITIAL_MIN_INTERVAL_MS } from '../adPolicy';
import { InterstitialController } from '../interstitialController';

import { FakeGateway } from '@/test-utils/fakeAds';

function setup() {
  const gateway = new FakeGateway();
  let now = 1_000_000;
  const controller = new InterstitialController(gateway, () => now);
  return {
    gateway,
    controller,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

const closures = (controller: InterstitialController, n: number) =>
  Array.from({ length: n }, () => controller.onClosureGenerated());

describe('InterstitialController', () => {
  it('pré-carrega uma única vez', () => {
    const { gateway, controller } = setup();
    controller.preload();
    controller.preload();
    expect(gateway.interstitials).toHaveLength(1);
    expect(gateway.lastInterstitial.loadCalls).toBe(1);
  });

  it('não mostra nos primeiros fechamentos e mostra no N-ésimo, se carregado', () => {
    const { gateway, controller } = setup();
    controller.preload();
    gateway.lastInterstitial.finishLoading();
    const results = closures(controller, INTERSTITIAL_EVERY_N_CLOSURES);
    expect(results.slice(0, -1).every((shown) => !shown)).toBe(true);
    expect(results.at(-1)).toBe(true);
    expect(gateway.interstitials[0].showCalls).toBe(1);
  });

  it('se não estiver carregado, não mostra, tenta carregar e mostra assim que possível', () => {
    const { gateway, controller } = setup();
    expect(closures(controller, INTERSTITIAL_EVERY_N_CLOSURES).at(-1)).toBe(false);
    expect(gateway.interstitials).toHaveLength(1); // começou a carregar
    gateway.lastInterstitial.finishLoading();
    expect(controller.onClosureGenerated()).toBe(true); // ainda "devido"
  });

  it('depois de mostrar, zera a contagem e respeita o intervalo mínimo', () => {
    const { gateway, controller, advance } = setup();
    controller.preload();
    gateway.lastInterstitial.finishLoading();
    closures(controller, INTERSTITIAL_EVERY_N_CLOSURES);
    gateway.interstitials[0].emit('closed'); // fecha e pré-carrega o próximo
    expect(gateway.interstitials).toHaveLength(2);
    gateway.lastInterstitial.finishLoading();

    expect(closures(controller, INTERSTITIAL_EVERY_N_CLOSURES).at(-1)).toBe(false); // intervalo
    advance(INTERSTITIAL_MIN_INTERVAL_MS);
    expect(controller.onClosureGenerated()).toBe(true);
  });

  it('um anúncio já exibido por outro fluxo (recompensado) adia o próximo intersticial', () => {
    const { gateway, controller } = setup();
    controller.preload();
    gateway.lastInterstitial.finishLoading();
    closures(controller, INTERSTITIAL_EVERY_N_CLOSURES - 1);
    controller.markAdShown();
    expect(closures(controller, INTERSTITIAL_EVERY_N_CLOSURES - 1).some(Boolean)).toBe(false);
  });

  it('erro no carregamento descarta o anúncio e a próxima tentativa recarrega', () => {
    const { gateway, controller } = setup();
    controller.preload();
    gateway.lastInterstitial.emit('error');
    expect(controller.onClosureGenerated()).toBe(false);
    closures(controller, INTERSTITIAL_EVERY_N_CLOSURES);
    expect(gateway.interstitials.length).toBeGreaterThan(1);
  });

  it('falha ao exibir ou ao criar não lança erro', async () => {
    const { gateway, controller } = setup();
    controller.preload();
    gateway.lastInterstitial.finishLoading();
    gateway.lastInterstitial.showError = new Error('falha');
    expect(() => closures(controller, INTERSTITIAL_EVERY_N_CLOSURES)).not.toThrow();
    await Promise.resolve();

    gateway.createInterstitial = () => {
      throw new Error('sdk fora do ar');
    };
    expect(() => controller.preload()).not.toThrow();
  });

  it('dispose remove os ouvintes', () => {
    const { gateway, controller } = setup();
    controller.preload();
    const ad = gateway.lastInterstitial;
    controller.dispose();
    expect(ad.listenerCount('closed')).toBe(0);
    expect(ad.listenerCount('error')).toBe(0);
  });
});
