import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useTelemetry } from '@/contexts/TelemetryContext';
import {
  admobGateway,
  InterstitialController,
  RewardedController,
  UNLOCK_DURATION_MS,
  type AdsGateway,
  type RewardOutcome,
} from '@/services/ads';

interface AdsContextValue {
  /** SDK inicializado: banner e anúncios em tela cheia podem ser pedidos. */
  ready: boolean;
  /** Fechamentos com mais jogos que o limite gratuito estão liberados. */
  largeClosureUnlocked: boolean;
  /** Quando a liberação termina (ms desde a época), se houver. */
  unlockExpiresAt: number | null;
  /** Mostra o anúncio recompensado; só libera após a confirmação do SDK. Nunca lança erro. */
  requestLargeClosureUnlock: () => Promise<RewardOutcome>;
  /** Informa que um fechamento foi gerado (decide se mostra um intersticial). */
  notifyClosureGenerated: () => void;
}

// Sem provider (ou com o SDK fora do ar) o app nunca bloqueia o usuário por causa de anúncios.
const INERT: AdsContextValue = {
  ready: false,
  largeClosureUnlocked: true,
  unlockExpiresAt: null,
  requestLargeClosureUnlock: async () => 'unavailable',
  notifyClosureGenerated: () => undefined,
};

const AdsContext = createContext<AdsContextValue>(INERT);

export function useAds(): AdsContextValue {
  return useContext(AdsContext);
}

interface AdsProviderProps {
  children: React.ReactNode;
  gateway?: AdsGateway;
  now?: () => number;
}

export function AdsProvider({
  children,
  gateway = admobGateway,
  now = Date.now,
}: AdsProviderProps) {
  const { track, recordError } = useTelemetry();
  const [ready, setReady] = useState(false);
  const [unlockExpiresAt, setUnlockExpiresAt] = useState<number | null>(null);

  const controllers = useMemo(
    () => ({
      interstitial: new InterstitialController(gateway, now),
      rewarded: new RewardedController(gateway),
    }),
    [gateway, now],
  );
  const readyRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    gateway
      .initialize()
      .then(() => {
        if (cancelled) return;
        readyRef.current = true;
        setReady(true);
        controllers.interstitial.preload();
        controllers.rewarded.preload();
      })
      .catch((error: unknown) => recordError(error, 'ads.initialize')); // sem SDK, o app segue sem anúncios
    return () => {
      cancelled = true;
      readyRef.current = false;
      controllers.interstitial.dispose();
      controllers.rewarded.dispose();
    };
  }, [gateway, controllers, recordError]);

  // Encerra a liberação no horário certo.
  useEffect(() => {
    if (unlockExpiresAt === null) return;
    const remaining = unlockExpiresAt - now();
    if (remaining <= 0) {
      setUnlockExpiresAt(null);
      return;
    }
    const timer = setTimeout(() => setUnlockExpiresAt(null), remaining);
    return () => clearTimeout(timer);
  }, [unlockExpiresAt, now]);

  const requestLargeClosureUnlock = useCallback(async (): Promise<RewardOutcome> => {
    if (!readyRef.current) return 'unavailable';
    try {
      const outcome = await controllers.rewarded.request();
      if (outcome === 'granted') {
        setUnlockExpiresAt(now() + UNLOCK_DURATION_MS);
        controllers.interstitial.markAdShown();
        track({ name: 'rewarded_ad_completed' });
      }
      return outcome;
    } catch {
      return 'unavailable';
    }
  }, [controllers, now, track]);

  const notifyClosureGenerated = useCallback(() => {
    if (readyRef.current) controllers.interstitial.onClosureGenerated();
  }, [controllers]);

  const value = useMemo<AdsContextValue>(
    () => ({
      ready,
      largeClosureUnlocked: unlockExpiresAt !== null && now() < unlockExpiresAt,
      unlockExpiresAt,
      requestLargeClosureUnlock,
      notifyClosureGenerated,
    }),
    [ready, unlockExpiresAt, now, requestLargeClosureUnlock, notifyClosureGenerated],
  );

  return <AdsContext.Provider value={value}>{children}</AdsContext.Provider>;
}
