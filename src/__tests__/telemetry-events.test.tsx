import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';

import GenerateScreen from '@/app/(tabs)/gerar';
import HomeScreen from '@/app/(tabs)/index';
import { AdsProvider } from '@/contexts/AdsContext';
import { HistoryProvider } from '@/contexts/HistoryContext';
import { TelemetryProvider } from '@/contexts/TelemetryContext';
import type { HistoryStorage } from '@/services/storage';
import { FakeGateway } from '@/test-utils/fakeAds';
import { FakeTelemetryGateway } from '@/test-utils/fakeTelemetry';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
}));

const settle = () =>
  act(async () => {
    await new Promise<void>((resolve) => setImmediate(resolve));
  });

async function renderApp(
  ui: React.ReactElement,
  { storage, ads = new FakeGateway() }: { storage?: HistoryStorage; ads?: FakeGateway } = {},
) {
  const telemetry = new FakeTelemetryGateway();
  render(
    <TelemetryProvider gateway={telemetry} collectionEnabled>
      <HistoryProvider storage={storage}>
        <AdsProvider gateway={ads}>{ui}</AdsProvider>
      </HistoryProvider>
    </TelemetryProvider>,
  );
  await settle();
  return { telemetry, ads };
}

const press = (label: string | RegExp) => fireEvent.press(screen.getByLabelText(label));

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});
afterEach(() => jest.restoreAllMocks());

describe('eventos de analytics', () => {
  it('abertura do app', async () => {
    const { telemetry } = await renderApp(<HomeScreen />);
    expect(telemetry.find('app_open')).toHaveLength(1);
  });

  it('modalidade escolhida na tela inicial e na tela Gerar (sem contar a repetida)', async () => {
    const { telemetry } = await renderApp(<HomeScreen />);
    press('Mega-Sena');
    expect(telemetry.find('lottery_selected')).toEqual([
      { name: 'lottery_selected', params: { lottery: 'megasena' } },
    ]);
  });

  it('modalidade escolhida nos botões da tela Gerar', async () => {
    const { telemetry } = await renderApp(<GenerateScreen />);
    press('Lotofácil'); // já é a selecionada: não conta
    press('Quina');
    press('Lotomania');
    expect(telemetry.find('lottery_selected').map((e) => e.params?.lottery)).toEqual([
      'quina',
      'lotomania',
    ]);
  });

  it('jogo avulso gerado e jogo salvo', async () => {
    const { telemetry } = await renderApp(<GenerateScreen />);
    press('Dezena 01, livre');
    press('Excluir');
    press('Dezena 02, livre');
    press('Dezena 03, livre');
    press('Gerar jogo');
    expect(telemetry.find('single_game_generated')).toEqual([
      {
        name: 'single_game_generated',
        params: { lottery: 'lotofacil', fixed_count: 1, excluded_count: 2 },
      },
    ]);
    expect(telemetry.find('game_saved')).toEqual([
      { name: 'game_saved', params: { lottery: 'lotofacil', mode: 'single' } },
    ]);
    await settle(); // a gravação do histórico termina dentro do teste
  });

  it('fechamento gerado e salvo', async () => {
    const { telemetry } = await renderApp(<GenerateScreen />);
    press('Mega-Sena');
    press('Fechamento');
    press('Gerar fechamento');
    expect(telemetry.find('closure_generated')).toEqual([
      {
        name: 'closure_generated',
        params: {
          lottery: 'megasena',
          pool_size: 10,
          games_count: 5,
          fixed_count: 0,
          excluded_count: 0,
          balance_optimal: 1,
        },
      },
    ]);
    expect(telemetry.find('game_saved')[0].params).toEqual({
      lottery: 'megasena',
      mode: 'closure',
    });
    await settle();
  });

  it('jogo compartilhado só quando o compartilhamento é concluído', async () => {
    const share = jest.spyOn(Share, 'share');
    const { telemetry } = await renderApp(<GenerateScreen />);
    press('Gerar jogo');

    share.mockResolvedValueOnce({ action: Share.dismissedAction });
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Compartilhar'));
    });
    share.mockRejectedValueOnce(new Error('x'));
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Compartilhar'));
    });
    expect(telemetry.find('game_shared')).toHaveLength(0);

    share.mockResolvedValueOnce({ action: Share.sharedAction });
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Compartilhar'));
    });
    expect(telemetry.find('game_shared')).toEqual([
      { name: 'game_shared', params: { lottery: 'lotofacil', mode: 'single' } },
    ]);
  });

  it('fechamento compartilhado informa o tipo correto', async () => {
    jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction });
    const { telemetry } = await renderApp(<GenerateScreen />);
    press('Fechamento');
    press('Gerar fechamento');
    await act(async () => {
      fireEvent.press(screen.getAllByLabelText('Compartilhar')[0]);
    });
    expect(telemetry.find('game_shared')[0].params).toEqual({
      lottery: 'lotofacil',
      mode: 'closure',
    });
  });

  it('anúncio recompensado concluído (só após a recompensa confirmada)', async () => {
    const { telemetry, ads } = await renderApp(<GenerateScreen />);
    press('Fechamento');
    press('Aumentar jogos'); // 6 jogos: precisa do anúncio
    ads.rewardeds[0].finishLoading();
    press('Assistir anúncio e gerar');
    await settle();
    await act(async () => {
      ads.rewardeds[0].emit('closed'); // fechou sem ganhar a recompensa
      await new Promise<void>((resolve) => setImmediate(resolve));
    });
    expect(telemetry.find('rewarded_ad_completed')).toHaveLength(0);

    ads.rewardeds[1].finishLoading();
    press('Assistir anúncio e gerar');
    await settle();
    await act(async () => {
      ads.rewardeds[1].emit('earnedReward');
      ads.rewardeds[1].emit('closed');
      await new Promise<void>((resolve) => setImmediate(resolve));
    });
    expect(telemetry.find('rewarded_ad_completed')).toHaveLength(1);
  });
});

describe('erros enviados ao Crashlytics', () => {
  it('falha ao gravar o histórico é registrada, sem atrapalhar o jogo', async () => {
    const storage: HistoryStorage = {
      load: async () => [],
      save: async () => {
        throw new Error('disco cheio');
      },
    };
    const { telemetry } = await renderApp(<GenerateScreen />, { storage });
    press('Gerar jogo');
    expect(screen.getByLabelText(/^Dezenas: /)).toBeTruthy();
    await waitFor(() => expect(telemetry.errors).toHaveLength(1));
    expect(telemetry.errors[0].context).toBe('history.persist');
    expect(telemetry.errors[0].error.message).toBe('disco cheio');
  });

  it('falha ao ler o histórico e ao iniciar os anúncios também são registradas', async () => {
    const storage: HistoryStorage = {
      load: async () => {
        throw new Error('leitura');
      },
      save: async () => undefined,
    };
    const ads = new FakeGateway();
    ads.initializeError = new Error('sem Play Services');
    const { telemetry } = await renderApp(<GenerateScreen />, { storage, ads });
    await waitFor(() =>
      expect(telemetry.errors.map((e) => e.context).sort()).toEqual([
        'ads.initialize',
        'history.load',
      ]),
    );
  });
});
