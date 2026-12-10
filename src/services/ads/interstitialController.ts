import { shouldShowInterstitial } from './adPolicy';
import type { AdsGateway, FullScreenAdHandle } from './types';

/**
 * Intersticial após fechamentos, com frequência controlada. Toda falha é engolida:
 * anúncio nunca pode atrapalhar a geração de jogos.
 */
export class InterstitialController {
  private ad: FullScreenAdHandle | null = null;
  private unsubscribes: (() => void)[] = [];
  private closuresSinceLastAd = 0;
  private lastAdShownAt: number | null = null;

  constructor(
    private readonly gateway: AdsGateway,
    private readonly now: () => number = Date.now,
  ) {}

  preload(): void {
    if (this.ad) return;
    try {
      const ad = this.gateway.createInterstitial();
      this.ad = ad;
      this.unsubscribes = [
        ad.on('closed', () => {
          this.dispose();
          this.preload();
        }),
        ad.on('error', () => this.dispose()), // a próxima tentativa recarrega
      ];
      ad.load();
    } catch {
      this.dispose();
    }
  }

  /** Registra que um anúncio em tela cheia acabou de aparecer (ex.: recompensado). */
  markAdShown(): void {
    this.lastAdShownAt = this.now();
    this.closuresSinceLastAd = 0;
  }

  /** Chamado a cada fechamento gerado. Retorna true se mostrou o anúncio. */
  onClosureGenerated(): boolean {
    this.closuresSinceLastAd += 1;
    const due = shouldShowInterstitial(
      { closuresSinceLastAd: this.closuresSinceLastAd, lastAdShownAt: this.lastAdShownAt },
      this.now(),
    );
    if (!due) return false;

    const ad = this.ad;
    if (!ad?.loaded) {
      this.preload();
      return false;
    }
    this.markAdShown();
    ad.show().catch(() => this.dispose());
    return true;
  }

  dispose(): void {
    this.unsubscribes.forEach((unsubscribe) => unsubscribe());
    this.unsubscribes = [];
    this.ad = null;
  }
}
