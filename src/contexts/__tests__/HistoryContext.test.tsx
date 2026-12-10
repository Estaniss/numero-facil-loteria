import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { HistoryProvider, useHistory } from '../HistoryContext';

import {
  createEntry,
  HISTORY_KEY,
  MAX_HISTORY_ENTRIES,
  type HistoryStorage,
} from '@/services/storage';

type Api = ReturnType<typeof useHistory>;

function setup(storage?: HistoryStorage) {
  const ref: { current: Api | null } = { current: null };
  function Probe() {
    const api = useHistory();
    ref.current = api;
    return <Text>{`${api.status}:${api.entries.length}:${api.persistError ? 'erro' : 'ok'}`}</Text>;
  }
  render(
    <HistoryProvider storage={storage}>
      <Probe />
    </HistoryProvider>,
  );
  return ref as { current: Api };
}

const draft = (n = 1) => ({ mode: 'single', lottery: 'quina', game: [n, 20, 30, 40, 50] }) as const;

async function stored() {
  return JSON.parse((await AsyncStorage.getItem(HISTORY_KEY)) ?? '[]') as { id: string }[];
}

beforeEach(() => AsyncStorage.clear());

describe('HistoryProvider', () => {
  it('carrega o histórico salvo', async () => {
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify([createEntry(draft())]));
    setup();
    expect(await screen.findByText('ready:1:ok')).toBeTruthy();
  });

  it('salva, persiste e remove', async () => {
    const api = setup();
    await screen.findByText('ready:0:ok');

    let id = '';
    await act(async () => {
      id = api.current.save(draft(1))?.id ?? '';
    });
    expect(await screen.findByText('ready:1:ok')).toBeTruthy();
    await waitFor(async () => expect((await stored()).map((e) => e.id)).toEqual([id]));

    await act(async () => api.current.remove(id));
    await waitFor(async () => expect(await stored()).toEqual([]));
  });

  it('mantém a ordem e grava tudo quando há várias ações seguidas', async () => {
    const api = setup();
    await screen.findByText('ready:0:ok');
    await act(async () => {
      api.current.save(draft(1));
      api.current.save(draft(2));
      api.current.save(draft(3));
    });
    await waitFor(async () => expect(await stored()).toHaveLength(3));
    expect(api.current.entries.map((e) => e.games[0][0])).toEqual([3, 2, 1]);
  });

  it('limpa tudo e respeita o teto de entradas', async () => {
    const api = setup();
    await screen.findByText('ready:0:ok');
    await act(async () => {
      for (let i = 0; i < MAX_HISTORY_ENTRIES + 5; i++) api.current.save(draft(1 + (i % 9)));
    });
    expect(api.current.entries).toHaveLength(MAX_HISTORY_ENTRIES);
    await act(async () => api.current.clear());
    await waitFor(async () => expect(await stored()).toEqual([]));
    expect(api.current.entries).toHaveLength(0);
  });

  it('falha de gravação não perde o jogo em memória e sinaliza o erro', async () => {
    const storage: HistoryStorage = {
      load: async () => [],
      save: async () => {
        throw new Error('disco cheio');
      },
    };
    const api = setup(storage);
    await screen.findByText('ready:0:ok');
    await act(async () => {
      api.current.save(draft());
    });
    expect(await screen.findByText('ready:1:erro')).toBeTruthy();
  });

  it('falha de leitura: não grava por cima do histórico e se recupera ao tentar de novo', async () => {
    const existing = createEntry(draft(9));
    let failLoad = true;
    const save = jest.fn(async () => undefined);
    const storage: HistoryStorage = {
      load: async () => {
        if (failLoad) throw new Error('leitura');
        return [existing];
      },
      save,
    };
    const api = setup(storage);
    expect(await screen.findByText('error:0:ok')).toBeTruthy();

    await act(async () => {
      api.current.save(draft(1)); // gerado enquanto a leitura está com erro
    });
    expect(save).not.toHaveBeenCalled(); // não sobrescreve o que não conseguiu ler
    expect(await screen.findByText('error:1:erro')).toBeTruthy();

    failLoad = false;
    await act(async () => api.current.reload());
    expect(await screen.findByText('ready:2:ok')).toBeTruthy(); // junta o antigo e o novo
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0]).toBeDefined();
  });

  it('sem provider o contexto é inerte e não quebra', () => {
    let value: Api | null = null;
    function Probe() {
      value = useHistory();
      return null;
    }
    render(<Probe />);
    expect(value!.status).toBe('ready');
    expect(value!.save(draft())).toBeNull();
  });
});
