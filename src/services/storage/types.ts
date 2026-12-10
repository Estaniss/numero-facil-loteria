import type { ClosureResult, LotteryId } from '@/core/loteria/types';

export type SavedGameMode = 'single' | 'closure';

interface SavedGameBase {
  readonly id: string;
  /** Data de criação em ISO 8601. */
  readonly createdAt: string;
  readonly lottery: LotteryId;
  /** Jogos gerados (um único jogo no avulso). */
  readonly games: readonly (readonly number[])[];
  readonly gamesCount: number;
}

export interface SavedSingleGame extends SavedGameBase {
  readonly mode: 'single';
}

export interface SavedClosure extends SavedGameBase {
  readonly mode: 'closure';
  readonly fixed: readonly number[];
  /** Pool, frequências e equilíbrio (os jogos ficam em `games`). */
  readonly closure: Omit<ClosureResult, 'games'>;
}

export type SavedGame = SavedSingleGame | SavedClosure;

export type SavedGameDraft =
  | { readonly mode: 'single'; readonly lottery: LotteryId; readonly game: readonly number[] }
  | {
      readonly mode: 'closure';
      readonly lottery: LotteryId;
      readonly result: ClosureResult;
      readonly fixed: readonly number[];
    };

/** Persistência do histórico (injetável nos testes). */
export interface HistoryStorage {
  load(): Promise<SavedGame[]>;
  save(entries: readonly SavedGame[]): Promise<void>;
}
