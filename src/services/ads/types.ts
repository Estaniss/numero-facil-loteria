/** Eventos que o app usa de um anúncio em tela cheia. */
export type AdEvent = 'loaded' | 'closed' | 'error' | 'earnedReward';

/** Anúncio em tela cheia (intersticial ou recompensado), independente do SDK. */
export interface FullScreenAdHandle {
  readonly loaded: boolean;
  load(): void;
  show(): Promise<void>;
  on(event: AdEvent, listener: () => void): () => void;
}

/** Porta de entrada do SDK de anúncios (trocável nos testes). */
export interface AdsGateway {
  initialize(): Promise<void>;
  createInterstitial(): FullScreenAdHandle;
  createRewarded(): FullScreenAdHandle;
}

/**
 * - granted: o SDK confirmou a recompensa;
 * - dismissed: o usuário fechou o anúncio antes de ganhar a recompensa;
 * - unavailable: sem anúncio (offline, sem preenchimento, SDK indisponível).
 */
export type RewardOutcome = 'granted' | 'dismissed' | 'unavailable';
