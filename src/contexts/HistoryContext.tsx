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
  asyncStorageHistory,
  createEntry,
  MAX_HISTORY_ENTRIES,
  mergeEntries,
  type HistoryStorage,
  type SavedGame,
  type SavedGameDraft,
} from '@/services/storage';

type HistoryStatus = 'loading' | 'ready' | 'error';

interface HistoryContextValue {
  entries: readonly SavedGame[];
  status: HistoryStatus;
  /** true quando a última gravação no aparelho falhou (o histórico segue em memória). */
  persistError: boolean;
  save: (draft: SavedGameDraft) => SavedGame | null;
  remove: (id: string) => void;
  clear: () => void;
  reload: () => void;
}

// Sem provider o histórico fica inerte: gerar jogos nunca depende da persistência.
const INERT: HistoryContextValue = {
  entries: [],
  status: 'ready',
  persistError: false,
  save: () => null,
  remove: () => undefined,
  clear: () => undefined,
  reload: () => undefined,
};

const HistoryContext = createContext<HistoryContextValue>(INERT);

export function useHistory(): HistoryContextValue {
  return useContext(HistoryContext);
}

interface HistoryProviderProps {
  children: React.ReactNode;
  storage?: HistoryStorage;
}

export function HistoryProvider({ children, storage = asyncStorageHistory }: HistoryProviderProps) {
  const { track, recordError } = useTelemetry();
  const [entries, setEntries] = useState<readonly SavedGame[]>([]);
  const [status, setStatus] = useState<HistoryStatus>('loading');
  const [persistError, setPersistError] = useState(false);

  const entriesRef = useRef<readonly SavedGame[]>([]);
  const loadedRef = useRef(false); // a leitura inicial já concluiu com sucesso
  const unsavedRef = useRef(false); // há entradas só em memória (criadas antes da leitura)
  const writeChain = useRef<Promise<void>>(Promise.resolve());
  const mounted = useRef(true);

  const persist = useCallback(
    (list: readonly SavedGame[]) => {
      // Gravações em fila: duas ações seguidas nunca se sobrepõem nem se invertem.
      writeChain.current = writeChain.current
        .then(() => storage.save(list))
        .then(() => {
          if (mounted.current) setPersistError(false);
        })
        .catch((error: unknown) => {
          recordError(error, 'history.persist');
          if (mounted.current) setPersistError(true);
        });
    },
    [storage, recordError],
  );

  const commit = useCallback(
    (next: readonly SavedGame[]) => {
      const capped = next.slice(0, MAX_HISTORY_ENTRIES);
      entriesRef.current = capped;
      setEntries(capped);
      if (loadedRef.current) {
        persist(capped);
      } else {
        // Nunca grava por cima de um histórico que ainda não conseguimos ler.
        unsavedRef.current = true;
        if (status === 'error') setPersistError(true);
      }
    },
    [persist, status],
  );

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const stored = await storage.load();
      if (!mounted.current) return;
      const merged = mergeEntries(entriesRef.current, stored);
      entriesRef.current = merged;
      setEntries(merged);
      loadedRef.current = true;
      setStatus('ready');
      setPersistError(false);
      if (unsavedRef.current) {
        unsavedRef.current = false;
        persist(merged);
      }
    } catch (error) {
      recordError(error, 'history.load');
      if (mounted.current) setStatus('error');
    }
  }, [persist, storage, recordError]);

  useEffect(() => {
    mounted.current = true;
    load().catch(() => undefined);
    return () => {
      mounted.current = false;
    };
  }, [load]);

  const value = useMemo<HistoryContextValue>(
    () => ({
      entries,
      status,
      persistError,
      save: (draft) => {
        const entry = createEntry(draft);
        commit([entry, ...entriesRef.current]);
        track({ name: 'game_saved', lottery: entry.lottery, mode: entry.mode });
        return entry;
      },
      remove: (id) => commit(entriesRef.current.filter((entry) => entry.id !== id)),
      clear: () => commit([]),
      reload: () => {
        load().catch(() => undefined);
      },
    }),
    [entries, status, persistError, commit, load, track],
  );

  return <HistoryContext.Provider value={value}>{children}</HistoryContext.Provider>;
}
