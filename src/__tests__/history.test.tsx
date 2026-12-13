import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, type AlertButton } from 'react-native';

import GenerateScreen from '@/app/(tabs)/gerar';
import HomeScreen from '@/app/(tabs)/index';
import MyGamesScreen from '@/app/(tabs)/meus-jogos';
import SavedGameScreen from '@/app/jogo/[id]';
import { HistoryProvider } from '@/contexts/HistoryContext';
import { LOTTERIES } from '@/core/loteria/configs';
import { createSeededRandom, generateClosure } from '@/core/loteria/generators';
import { createEntry, HISTORY_KEY, type HistoryStorage, type SavedGame } from '@/services/storage';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
}));

const mockParams = useLocalSearchParams as jest.Mock;
const push = router.push as jest.Mock;
const navigate = router.navigate as jest.Mock;
const back = router.back as jest.Mock;

const single = (when: Date, lottery: 'megasena' | 'quina' = 'megasena'): SavedGame =>
  createEntry(
    {
      mode: 'single',
      lottery,
      game: lottery === 'megasena' ? [3, 12, 25, 41, 50, 60] : [5, 9, 40, 41, 80],
    },
    when,
  );

const closureEntry = (when: Date): SavedGame =>
  createEntry(
    {
      mode: 'closure',
      lottery: 'megasena',
      result: generateClosure(
        LOTTERIES.megasena,
        { poolSize: 10, gamesCount: 5 },
        createSeededRandom(2),
      ),
      fixed: [],
    },
    when,
  );

async function seed(entries: SavedGame[]) {
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
}

function withHistory(ui: React.ReactElement, storage?: HistoryStorage) {
  return render(<HistoryProvider storage={storage}>{ui}</HistoryProvider>);
}

function confirmAlert(label: string) {
  const spy = Alert.alert as unknown as jest.Mock;
  const buttons = spy.mock.calls.at(-1)[2] as AlertButton[];
  act(() => buttons.find((b) => b.text === label)?.onPress?.());
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  mockParams.mockReturnValue({});
});
afterEach(() => jest.restoreAllMocks());

describe('Meus jogos', () => {
  it('mostra o estado vazio depois de carregar', async () => {
    withHistory(<MyGamesScreen />);
    expect(await screen.findByText('Nenhum jogo salvo ainda')).toBeTruthy();
  });

  it('lista os jogos salvos, do mais novo ao mais antigo, e abre o detalhe', async () => {
    const older = single(new Date(2026, 11, 8, 9, 5), 'quina');
    const newer = closureEntry(new Date(2026, 11, 9, 14, 35));
    await seed([older, newer]);
    withHistory(<MyGamesScreen />);

    const cards = await screen.findAllByLabelText(/^(Mega-Sena|Quina), /);
    expect(cards.map((c) => c.props.accessibilityLabel)).toEqual([
      'Mega-Sena, Fechamento · 5 jogos, 09/12/2026 · 14:35',
      'Quina, Jogo avulso, 08/12/2026 · 09:05',
    ]);

    fireEvent.press(cards[1]);
    expect(push).toHaveBeenCalledWith({ pathname: '/jogo/[id]', params: { id: older.id } });
  });

  it('mostra 20 jogos por vez e carrega os demais sob demanda', async () => {
    await seed(Array.from({ length: 45 }, (_, i) => single(new Date(2026, 0, 1, 0, i))));
    withHistory(<MyGamesScreen />);
    expect(await screen.findAllByLabelText(/^Mega-Sena, Jogo avulso/)).toHaveLength(20);

    fireEvent.press(screen.getByLabelText('Mostrar mais (25 restantes)'));
    expect(screen.getAllByLabelText(/^Mega-Sena, Jogo avulso/)).toHaveLength(40);

    fireEvent.press(screen.getByLabelText('Mostrar mais (5 restantes)'));
    expect(screen.getAllByLabelText(/^Mega-Sena, Jogo avulso/)).toHaveLength(45);
    expect(screen.queryByLabelText(/^Mostrar mais/)).toBeNull();
  });

  it('com até 20 jogos não mostra o botão "Mostrar mais"', async () => {
    await seed(Array.from({ length: 20 }, (_, i) => single(new Date(2026, 0, 1, 0, i))));
    withHistory(<MyGamesScreen />);
    expect(await screen.findAllByLabelText(/^Mega-Sena, Jogo avulso/)).toHaveLength(20);
    expect(screen.queryByLabelText(/^Mostrar mais/)).toBeNull();
  });

  it('limpa o histórico só depois da confirmação', async () => {
    await seed([single(new Date(2026, 11, 8)), single(new Date(2026, 11, 9))]);
    withHistory(<MyGamesScreen />);
    fireEvent.press(await screen.findByLabelText('Limpar histórico'));
    expect(Alert.alert).toHaveBeenCalledWith(
      'Limpar histórico',
      expect.stringContaining('2 jogos'),
      expect.any(Array),
    );
    expect(await screen.findAllByLabelText(/^Mega-Sena, /)).toHaveLength(2);

    confirmAlert('Excluir tudo');
    expect(await screen.findByText('Nenhum jogo salvo ainda')).toBeTruthy();
    await waitFor(async () =>
      expect(JSON.parse((await AsyncStorage.getItem(HISTORY_KEY))!)).toEqual([]),
    );
  });

  it('mostra erro de leitura com opção de tentar novamente', async () => {
    let fail = true;
    const storage: HistoryStorage = {
      load: async () => {
        if (fail) throw new Error('x');
        return [single(new Date(2026, 11, 9))];
      },
      save: async () => undefined,
    };
    withHistory(<MyGamesScreen />, storage);
    expect(await screen.findByText('Não foi possível ler os jogos salvos')).toBeTruthy();
    fail = false;
    fireEvent.press(screen.getByLabelText('Tentar novamente'));
    expect(await screen.findAllByLabelText(/^Mega-Sena, /)).toHaveLength(1);
  });
});

describe('Início: últimos jogos salvos', () => {
  it('mostra os 3 mais recentes e o atalho para ver todos', async () => {
    await seed([
      single(new Date(2026, 11, 9, 10)),
      single(new Date(2026, 11, 8, 10)),
      single(new Date(2026, 11, 7, 10)),
      single(new Date(2026, 11, 6, 10)),
    ]);
    withHistory(<HomeScreen />);
    expect(await screen.findAllByLabelText(/^Mega-Sena, Jogo avulso/)).toHaveLength(3);
    fireEvent.press(screen.getByLabelText('Ver todos os jogos'));
    expect(navigate).toHaveBeenCalledWith('/meus-jogos');
  });

  it('com 3 jogos ou menos não mostra "Ver todos" e abre o detalhe ao tocar', async () => {
    const entry = single(new Date(2026, 11, 9, 10));
    await seed([entry]);
    withHistory(<HomeScreen />);
    fireEvent.press(await screen.findByLabelText(/^Mega-Sena, Jogo avulso/));
    expect(push).toHaveBeenCalledWith({ pathname: '/jogo/[id]', params: { id: entry.id } });
    expect(screen.queryByLabelText('Ver todos os jogos')).toBeNull();
    expect(screen.queryByText('Nenhum jogo salvo ainda')).toBeNull();
  });
});

describe('Detalhe do jogo', () => {
  it('mostra o jogo avulso com copiar e compartilhar', async () => {
    const entry = single(new Date(2026, 11, 9, 14, 35));
    await seed([entry]);
    mockParams.mockReturnValue({ id: entry.id });
    withHistory(<SavedGameScreen />);
    expect(await screen.findByText('Mega-Sena')).toBeTruthy();
    expect(screen.getByText('Jogo avulso · 09/12/2026 · 14:35')).toBeTruthy();
    expect(screen.getByLabelText('Dezenas: 03, 12, 25, 41, 50, 60')).toBeTruthy();
    expect(screen.getByLabelText('Copiar')).toBeTruthy();
    expect(screen.getByLabelText('Compartilhar')).toBeTruthy();
  });

  it('reconstrói o fechamento salvo (jogos, equilíbrio e frequência)', async () => {
    const entry = closureEntry(new Date(2026, 11, 9, 14, 35));
    await seed([entry]);
    mockParams.mockReturnValue({ id: entry.id });
    withHistory(<SavedGameScreen />);
    expect(await screen.findByText('Seu fechamento')).toBeTruthy();
    expect(screen.getByText('5 jogos · pool de 10 dezenas')).toBeTruthy();
    expect(screen.getByText('Equilíbrio ótimo')).toBeTruthy();
    expect(screen.getAllByLabelText(/^Dezena \d\d: 3 jogos$/)).toHaveLength(10);
  });

  it('exclui após confirmar e volta', async () => {
    const entry = single(new Date(2026, 11, 9));
    await seed([entry]);
    mockParams.mockReturnValue({ id: entry.id });
    withHistory(<SavedGameScreen />);
    fireEvent.press(await screen.findByLabelText('Excluir jogo'));
    expect(back).not.toHaveBeenCalled(); // só depois de confirmar
    confirmAlert('Excluir');
    expect(back).toHaveBeenCalledTimes(1);
    await waitFor(async () =>
      expect(JSON.parse((await AsyncStorage.getItem(HISTORY_KEY))!)).toEqual([]),
    );
  });

  it('avisa quando o jogo não existe', async () => {
    mockParams.mockReturnValue({ id: 'inexistente' });
    withHistory(<SavedGameScreen />);
    expect(await screen.findByText('Jogo não encontrado')).toBeTruthy();
    const [arrow, button] = screen.getAllByLabelText('Voltar'); // seta do topo e botão
    fireEvent.press(arrow);
    fireEvent.press(button);
    expect(back).toHaveBeenCalledTimes(2);
  });
});

describe('Salvamento automático', () => {
  const storedEntries = async () =>
    JSON.parse((await AsyncStorage.getItem(HISTORY_KEY)) ?? '[]') as SavedGame[];

  it('o jogo avulso é salvo ao gerar', async () => {
    withHistory(<GenerateScreen />);
    fireEvent.press(screen.getByLabelText('Gerar jogo'));
    expect(screen.getByText('Salvo em Meus jogos')).toBeTruthy();
    await waitFor(async () => expect(await storedEntries()).toHaveLength(1));
    const [entry] = await storedEntries();
    expect(entry).toMatchObject({ mode: 'single', lottery: 'lotofacil', gamesCount: 1 });
    expect(entry.games[0]).toHaveLength(15);

    fireEvent.press(screen.getByLabelText('Gerar novamente'));
    await waitFor(async () => expect(await storedEntries()).toHaveLength(2));
  });

  it('o fechamento é salvo ao gerar', async () => {
    withHistory(<GenerateScreen />);
    fireEvent.press(screen.getByLabelText('Fechamento'));
    fireEvent.press(screen.getByLabelText('Gerar fechamento'));
    await waitFor(async () => expect(await storedEntries()).toHaveLength(1));
    const [entry] = await storedEntries();
    expect(entry).toMatchObject({ mode: 'closure', gamesCount: 5 });
  });

  it('se não conseguir gravar, o jogo aparece mesmo assim e o aviso é mostrado', async () => {
    const storage: HistoryStorage = {
      load: async () => [],
      save: async () => {
        throw new Error('disco cheio');
      },
    };
    withHistory(<GenerateScreen />, storage);
    fireEvent.press(screen.getByLabelText('Gerar jogo'));
    expect(screen.getByLabelText(/^Dezenas: /)).toBeTruthy();
    expect(await screen.findByText(/Não foi possível salvar no aparelho/)).toBeTruthy();
  });
});
