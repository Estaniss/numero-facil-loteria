import AsyncStorage from '@react-native-async-storage/async-storage';

import type { HistoryStorage, SavedGame, SavedGameDraft } from './types';

import { LOTTERIES } from '@/core/loteria/configs';
import type { LotteryConfig, LotteryId } from '@/core/loteria/types';

export const HISTORY_KEY = '@numerofacil/history/v1';
/** Teto de entradas: protege o limite de armazenamento do AsyncStorage no Android. */
export const MAX_HISTORY_ENTRIES = 100;

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function isNumberList(value: unknown, config: LotteryConfig, length?: number): value is number[] {
  return (
    Array.isArray(value) &&
    (length === undefined || value.length === length) &&
    new Set(value).size === value.length &&
    value.every((n) => Number.isInteger(n) && n >= config.minNumber && n <= config.maxNumber)
  );
}

function isClosureData(value: unknown, config: LotteryConfig): boolean {
  if (!isObject(value) || !isNumberList(value.pool, config)) return false;
  const { frequencies, balance } = value;
  return (
    Array.isArray(frequencies) &&
    frequencies.every(
      (f) => isObject(f) && Number.isInteger(f.number) && Number.isInteger(f.count),
    ) &&
    isObject(balance) &&
    ['minCount', 'maxCount', 'spread', 'idealSpread', 'score'].every(
      (key) => typeof balance[key] === 'number',
    ) &&
    typeof balance.isOptimal === 'boolean' &&
    typeof balance.coversAllPool === 'boolean'
  );
}

/** Aceita apenas entradas íntegras; qualquer dado fora do formato esperado é descartado. */
export function isSavedGame(value: unknown): value is SavedGame {
  if (!isObject(value)) return false;
  const { id, createdAt, lottery, mode, games, gamesCount } = value;
  if (typeof id !== 'string' || id === '') return false;
  if (typeof createdAt !== 'string' || Number.isNaN(Date.parse(createdAt))) return false;
  if (typeof lottery !== 'string' || !(lottery in LOTTERIES)) return false;
  const config = LOTTERIES[lottery as LotteryId];
  if (!Array.isArray(games) || games.length === 0 || gamesCount !== games.length) return false;
  if (!games.every((game) => isNumberList(game, config, config.picksPerGame))) return false;

  if (mode === 'single') return games.length === 1;
  if (mode === 'closure') {
    return isNumberList(value.fixed, config) && isClosureData(value.closure, config);
  }
  return false;
}

/** Converte o texto salvo em entradas válidas. JSON inválido vira lista vazia. */
export function parseHistory(raw: string | null): SavedGame[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isSavedGame) : [];
  } catch {
    return [];
  }
}

let idCounter = 0;

function createId(): string {
  idCounter += 1;
  return `${Date.now().toString(36)}${idCounter.toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** Monta a entrada completa (id, data e quantidade de jogos) a partir de um rascunho. */
export function createEntry(draft: SavedGameDraft, now: Date = new Date()): SavedGame {
  const base = { id: createId(), createdAt: now.toISOString(), lottery: draft.lottery };
  if (draft.mode === 'single') {
    return { ...base, mode: 'single', games: [[...draft.game]], gamesCount: 1 };
  }
  const { games, ...closure } = draft.result;
  return {
    ...base,
    mode: 'closure',
    games: games.map((game) => [...game]),
    gamesCount: games.length,
    fixed: [...draft.fixed],
    closure,
  };
}

/** União por id, da mais nova para a mais antiga, respeitando o teto. */
export function mergeEntries(
  current: readonly SavedGame[],
  stored: readonly SavedGame[],
): SavedGame[] {
  const known = new Set(current.map((entry) => entry.id));
  return [...current, ...stored.filter((entry) => !known.has(entry.id))]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, MAX_HISTORY_ENTRIES);
}

export const asyncStorageHistory: HistoryStorage = {
  async load() {
    return parseHistory(await AsyncStorage.getItem(HISTORY_KEY));
  },
  async save(entries) {
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
  },
};
