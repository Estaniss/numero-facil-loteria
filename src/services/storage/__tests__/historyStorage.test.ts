import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  asyncStorageHistory,
  createEntry,
  HISTORY_KEY,
  isSavedGame,
  MAX_HISTORY_ENTRIES,
  mergeEntries,
  parseHistory,
  type SavedGame,
} from '..';

import { LOTTERIES } from '@/core/loteria/configs';
import { createSeededRandom, generateClosure } from '@/core/loteria/generators';

const closureResult = generateClosure(
  LOTTERIES.megasena,
  { poolSize: 10, gamesCount: 5, fixed: [7] },
  createSeededRandom(4),
);

const single = () =>
  createEntry({ mode: 'single', lottery: 'megasena', game: [3, 12, 25, 41, 50, 60] });
const closure = () =>
  createEntry({ mode: 'closure', lottery: 'megasena', result: closureResult, fixed: [7] });

describe('createEntry', () => {
  it('monta o jogo avulso com id, data e quantidade', () => {
    const now = new Date(2026, 11, 9, 14, 35);
    const entry = createEntry({ mode: 'single', lottery: 'quina', game: [1, 2, 3, 4, 5] }, now);
    expect(entry).toMatchObject({
      mode: 'single',
      lottery: 'quina',
      games: [[1, 2, 3, 4, 5]],
      gamesCount: 1,
      createdAt: now.toISOString(),
    });
    expect(entry.id).toBeTruthy();
  });

  it('guarda o fechamento: jogos no topo e pool/frequências/equilíbrio em closure', () => {
    const entry = closure();
    expect(entry.mode).toBe('closure');
    expect(entry.gamesCount).toBe(5);
    expect(entry.games).toEqual(closureResult.games);
    if (entry.mode === 'closure') {
      expect(entry.fixed).toEqual([7]);
      expect(entry.closure.pool).toEqual(closureResult.pool);
      expect(entry.closure.balance).toEqual(closureResult.balance);
      expect('games' in entry.closure).toBe(false);
    }
  });

  it('gera ids diferentes mesmo no mesmo instante', () => {
    const ids = new Set(Array.from({ length: 200 }, () => single().id));
    expect(ids.size).toBe(200);
  });
});

describe('parseHistory / isSavedGame', () => {
  it('faz o ciclo completo de JSON', () => {
    const entries = [single(), closure()];
    expect(parseHistory(JSON.stringify(entries))).toEqual(entries);
  });

  it('trata ausência e JSON inválido como histórico vazio', () => {
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory('')).toEqual([]);
    expect(parseHistory('{quebrado')).toEqual([]);
    expect(parseHistory('{"a":1}')).toEqual([]);
  });

  it('descarta apenas as entradas inválidas', () => {
    const good = single();
    const bad = [
      { ...good, id: '' },
      { ...good, createdAt: 'ontem' },
      { ...good, lottery: 'bingo' },
      { ...good, mode: 'outro' },
      { ...good, gamesCount: 2 },
      { ...good, games: [[1, 2, 3]] }, // quantidade de dezenas errada
      { ...good, games: [[3, 12, 25, 41, 50, 61]] }, // fora do intervalo
      { ...good, games: [[3, 3, 25, 41, 50, 60]] }, // repetida
      { ...closure(), closure: { pool: [1] } },
      { ...closure(), fixed: [999] },
      null,
      'texto',
      42,
    ];
    expect(bad.some((item) => isSavedGame(item))).toBe(false);
    expect(parseHistory(JSON.stringify([...bad, good]))).toEqual([good]);
  });

  it('aceita a dezena 00 da Lotomania', () => {
    const game = Array.from({ length: 50 }, (_, i) => i);
    const entry = createEntry({ mode: 'single', lottery: 'lotomania', game });
    expect(isSavedGame(entry)).toBe(true);
  });
});

describe('mergeEntries', () => {
  const at = (iso: string): SavedGame => ({ ...single(), createdAt: iso });

  it('une por id, ordena do mais novo ao mais antigo e respeita o teto', () => {
    const a = at('2026-01-01T10:00:00.000Z');
    const b = at('2026-01-02T10:00:00.000Z');
    expect(mergeEntries([a], [b, a]).map((e) => e.id)).toEqual([b.id, a.id]);

    const many = Array.from({ length: MAX_HISTORY_ENTRIES + 20 }, (_, i) =>
      at(new Date(2026, 0, 1, 0, i).toISOString()),
    );
    const merged = mergeEntries([], many);
    expect(merged).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(merged[0].createdAt).toBe(many[many.length - 1].createdAt); // os mais novos ficam
  });
});

describe('asyncStorageHistory', () => {
  beforeEach(() => AsyncStorage.clear());

  it('grava e lê do AsyncStorage', async () => {
    const entries = [single(), closure()];
    await asyncStorageHistory.save(entries);
    expect(await AsyncStorage.getItem(HISTORY_KEY)).toBe(JSON.stringify(entries));
    await expect(asyncStorageHistory.load()).resolves.toEqual(entries);
  });

  it('retorna vazio quando nada foi salvo', async () => {
    await expect(asyncStorageHistory.load()).resolves.toEqual([]);
  });
});
