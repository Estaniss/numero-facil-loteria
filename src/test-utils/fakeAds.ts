import type { AdEvent, AdsGateway, FullScreenAdHandle } from '@/services/ads';

/** Anúncio falso: os testes disparam os eventos manualmente com `emit`. */
export class FakeAd implements FullScreenAdHandle {
  loaded = false;
  loadCalls = 0;
  showCalls = 0;
  showError: Error | null = null;
  private listeners = new Map<AdEvent, Set<() => void>>();

  load(): void {
    this.loadCalls += 1;
  }

  show(): Promise<void> {
    this.showCalls += 1;
    return this.showError ? Promise.reject(this.showError) : Promise.resolve();
  }

  on(event: AdEvent, listener: () => void): () => void {
    const set = this.listeners.get(event) ?? new Set();
    set.add(listener);
    this.listeners.set(event, set);
    return () => set.delete(listener);
  }

  listenerCount(event: AdEvent): number {
    return this.listeners.get(event)?.size ?? 0;
  }

  /** Simula o carregamento concluído. */
  finishLoading(): void {
    this.loaded = true;
    this.emit('loaded');
  }

  emit(event: AdEvent): void {
    [...(this.listeners.get(event) ?? [])].forEach((listener) => listener());
  }
}

export class FakeGateway implements AdsGateway {
  interstitials: FakeAd[] = [];
  rewardeds: FakeAd[] = [];
  initializeError: Error | null = null;
  initializeCalls = 0;
  /** Quando true, todo anúncio criado já nasce carregado. */
  autoLoaded = false;

  async initialize(): Promise<void> {
    this.initializeCalls += 1;
    if (this.initializeError) throw this.initializeError;
  }

  createInterstitial(): FakeAd {
    return this.track(this.interstitials);
  }

  createRewarded(): FakeAd {
    return this.track(this.rewardeds);
  }

  get lastInterstitial(): FakeAd {
    return this.interstitials[this.interstitials.length - 1];
  }

  get lastRewarded(): FakeAd {
    return this.rewardeds[this.rewardeds.length - 1];
  }

  private track(list: FakeAd[]): FakeAd {
    const ad = new FakeAd();
    ad.loaded = this.autoLoaded;
    list.push(ad);
    return ad;
  }
}
