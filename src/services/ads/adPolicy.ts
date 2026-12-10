/** Jogos por fechamento liberados sem anúncio. */
export const FREE_CLOSURE_GAMES = 5;
/** Quanto tempo um anúncio recompensado libera fechamentos maiores. */
export const UNLOCK_DURATION_MS = 30 * 60 * 1000;
/** Um intersticial no máximo a cada N fechamentos gerados... */
export const INTERSTITIAL_EVERY_N_CLOSURES = 3;
/** ...e nunca em menos de 3 minutos desde o último anúncio em tela cheia. */
export const INTERSTITIAL_MIN_INTERVAL_MS = 3 * 60 * 1000;
/** Tempo máximo esperando o anúncio recompensado carregar antes de liberar sem ele. */
export const REWARDED_WAIT_MS = 5000;

export interface InterstitialState {
  closuresSinceLastAd: number;
  lastAdShownAt: number | null;
}

export function shouldShowInterstitial(state: InterstitialState, now: number): boolean {
  if (state.closuresSinceLastAd < INTERSTITIAL_EVERY_N_CLOSURES) return false;
  return state.lastAdShownAt === null || now - state.lastAdShownAt >= INTERSTITIAL_MIN_INTERVAL_MS;
}
