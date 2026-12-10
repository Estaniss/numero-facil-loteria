import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { SetProbabilityCard } from '../SetProbabilityCard';

import { LOTTERIES } from '@/core/loteria/configs';
import { createSeededRandom, generateClosure } from '@/core/loteria/generators';
import { expectedPrizedGames, setTierProbabilitiesAsync } from '@/core/loteria/statistics';
import { formatExpected } from '@/utils/probability';

jest.unmock('@/hooks/useSetProbabilities');
jest.mock('@/core/loteria/statistics', () => {
  const actual = jest.requireActual('@/core/loteria/statistics');
  return { ...actual, setTierProbabilitiesAsync: jest.fn(actual.setTierProbabilitiesAsync) };
});

const asyncMock = setTierProbabilitiesAsync as jest.Mock;
const actualAsync = jest.requireActual('@/core/loteria/statistics').setTierProbabilitiesAsync;

const closure = (lottery: keyof typeof LOTTERIES, poolSize: number, gamesCount: number) =>
  generateClosure(LOTTERIES[lottery], { poolSize, gamesCount }, createSeededRandom(3)).games;

beforeEach(() => asyncMock.mockClear());

afterEach(() => {
  jest.restoreAllMocks();
  asyncMock.mockImplementation(actualAsync);
});

describe('SetProbabilityCard', () => {
  it('mostra "calculando" e depois as faixas com cálculo exato (Mega-Sena 10/5)', async () => {
    render(<SetProbabilityCard lottery={LOTTERIES.megasena} games={closure('megasena', 10, 5)} />);
    expect(screen.getByLabelText('Calculando as chances do conjunto')).toBeTruthy();

    expect(
      await screen.findByText('Cálculo exato, considerando a sobreposição entre os jogos.'),
    ).toBeTruthy();
    expect(screen.queryByLabelText('Calculando as chances do conjunto')).toBeNull();
    // Faixas da maior para a menor: sena, quina, quadra.
    const rows = screen.getAllByLabelText(/acertos/);
    expect(rows.map((r) => r.props.accessibilityLabel.split(':')[0])).toEqual([
      '6 acertos ou mais',
      '5 acertos ou mais',
      '4 acertos ou mais',
    ]);
    expect(screen.getByText(/Probabilidades matemáticas\. Gerar jogos/)).toBeTruthy();
  });

  it('mostra a quantidade esperada de jogos premiados já na primeira renderização', async () => {
    const games = closure('megasena', 10, 5);
    render(<SetProbabilityCard lottery={LOTTERIES.megasena} games={games} />);
    const expected = formatExpected(expectedPrizedGames(LOTTERIES.megasena, 5));
    expect(screen.getByText(`${expected} de 5`)).toBeTruthy();
    await screen.findByText(/Cálculo exato/); // deixa o cálculo terminar dentro do teste
  });

  it('usa simulação quando o conjunto é grande e avisa o método (Lotomania)', async () => {
    render(
      <SetProbabilityCard lottery={LOTTERIES.lotomania} games={closure('lotomania', 60, 5)} />,
    );
    expect(
      await screen.findByText(/Estimativa por simulação de \d+ sorteios/, {}, { timeout: 10000 }),
    ).toBeTruthy();
    expect(screen.getByLabelText(/^0 acertos:/)).toBeTruthy(); // faixa "exatamente 0"
    expect(screen.getByLabelText(/^15 acertos ou mais:/)).toBeTruthy();
  }, 20000);

  it('mostra erro e permite tentar novamente', async () => {
    asyncMock.mockRejectedValueOnce(new Error('falha'));
    render(<SetProbabilityCard lottery={LOTTERIES.megasena} games={closure('megasena', 10, 5)} />);
    expect(await screen.findByText('Não foi possível calcular as chances.')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Tentar novamente'));
    expect(await screen.findByText(/Cálculo exato/)).toBeTruthy();
    expect(asyncMock).toHaveBeenCalledTimes(2);
  });

  it('cancela o cálculo ao desmontar, sem atualizar estado depois', async () => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { unmount } = render(
      <SetProbabilityCard lottery={LOTTERIES.lotomania} games={closure('lotomania', 60, 5)} />,
    );
    const options = asyncMock.mock.calls.at(-1)[2] as { isCancelled: () => boolean };
    expect(options.isCancelled()).toBe(false);
    unmount();
    expect(options.isCancelled()).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(errors).not.toHaveBeenCalled();
  });

  it('recalcula quando os jogos mudam', async () => {
    const { rerender } = render(
      <SetProbabilityCard lottery={LOTTERIES.megasena} games={closure('megasena', 10, 5)} />,
    );
    await screen.findByText(/Cálculo exato/);
    rerender(
      <SetProbabilityCard lottery={LOTTERIES.megasena} games={closure('megasena', 12, 4)} />,
    );
    await waitFor(() => expect(asyncMock).toHaveBeenCalledTimes(2));
    expect(screen.getByText(/ de 4$/)).toBeTruthy(); // quantidade esperada já usa os 4 jogos novos
    await screen.findByText(/Cálculo exato/);
  });
});
