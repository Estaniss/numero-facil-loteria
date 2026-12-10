import { REWARDED_WAIT_MS } from './adPolicy';
import type { AdsGateway, FullScreenAdHandle, RewardOutcome } from './types';

interface Slot {
  ad: FullScreenAdHandle;
  earned: boolean;
  settle?: (outcome: RewardOutcome) => void;
  unsubscribes: (() => void)[];
}

/**
 * Anúncio recompensado. A recompensa só é concedida depois que o SDK confirma
 * (evento earnedReward); fechar antes disso resulta em `dismissed`.
 */
export class RewardedController {
  private slot: Slot | null = null;
  private pending: Promise<RewardOutcome> | null = null;
  private readonly changeListeners = new Set<() => void>();

  constructor(
    private readonly gateway: AdsGateway,
    private readonly waitMs: number = REWARDED_WAIT_MS,
  ) {}

  preload(): void {
    if (this.slot) return;
    try {
      const ad = this.gateway.createRewarded();
      const slot: Slot = { ad, earned: false, unsubscribes: [] };
      this.slot = slot;
      slot.unsubscribes = [
        ad.on('loaded', () => this.notify()),
        ad.on('earnedReward', () => {
          slot.earned = true;
        }),
        ad.on('closed', () => {
          const { earned, settle } = slot;
          this.dispose();
          this.preload();
          settle?.(earned ? 'granted' : 'dismissed');
        }),
        ad.on('error', () => {
          const { earned, settle } = slot;
          this.dispose();
          this.notify();
          settle?.(earned ? 'granted' : 'unavailable');
        }),
      ];
      ad.load();
    } catch {
      this.dispose();
    }
  }

  /** Mostra o anúncio e resolve quando ele termina. Chamadas simultâneas compartilham o resultado. */
  request(): Promise<RewardOutcome> {
    if (!this.pending) {
      this.pending = this.run().finally(() => {
        this.pending = null;
      });
    }
    return this.pending;
  }

  dispose(): void {
    this.slot?.unsubscribes.forEach((unsubscribe) => unsubscribe());
    this.slot = null;
  }

  private notify(): void {
    this.changeListeners.forEach((listener) => listener());
  }

  private waitForLoaded(): Promise<boolean> {
    return new Promise((resolve) => {
      if (this.slot?.ad.loaded) return resolve(true);
      if (!this.slot) return resolve(false);
      const finish = (loaded: boolean) => {
        clearTimeout(timer);
        this.changeListeners.delete(check);
        resolve(loaded);
      };
      const check = () => {
        if (this.slot?.ad.loaded) finish(true);
        else if (!this.slot) finish(false);
      };
      const timer = setTimeout(() => finish(false), this.waitMs);
      this.changeListeners.add(check);
    });
  }

  private async run(): Promise<RewardOutcome> {
    this.preload();
    if (!(await this.waitForLoaded())) return 'unavailable';

    const slot = this.slot;
    if (!slot) return 'unavailable';
    return new Promise<RewardOutcome>((resolve) => {
      slot.settle = resolve;
      slot.ad.show().catch(() => {
        this.dispose();
        resolve('unavailable');
      });
    });
  }
}
