import { fireEvent, render, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';

import { SingleGamePanel } from '../SingleGamePanel';

import GenerateScreen from '@/app/(tabs)/gerar';
import { LOTTERIES } from '@/core/loteria/configs';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
}));

// Cada bola é um LinearGradient: contar suas renderizações mede o trabalho feito pela grade.
let mockGradientRenders = 0;
jest.mock('expo-linear-gradient', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    LinearGradient: (props: object) => {
      mockGradientRenders += 1;
      return React.createElement(View, props);
    },
  };
});
beforeEach(() => {
  mockGradientRenders = 0;
  (useLocalSearchParams as jest.Mock).mockReturnValue({});
});

const press = (label: string) => fireEvent.press(screen.getByLabelText(label));

describe('grade de dezenas', () => {
  it.each([
    ['lotofacil', 'Dezena 05, livre', 25],
    ['lotomania', 'Dezena 42, livre', 100],
  ] as const)('%s: tocar numa dezena renderiza só ela (e não as outras %i)', (id, label, total) => {
    render(<SingleGamePanel lottery={LOTTERIES[id]} />);
    mockGradientRenders = 0;
    press(label);
    // Antes das otimizações: 27 (Lotofácil) e 102 (Lotomania) renderizações por toque.
    expect(mockGradientRenders).toBeLessThanOrEqual(6);
    expect(mockGradientRenders).toBeLessThan(total / 4);
  });

  it('tocar em várias dezenas seguidas mantém o custo baixo por toque', () => {
    render(<SingleGamePanel lottery={LOTTERIES.megasena} />);
    mockGradientRenders = 0;
    for (const n of ['01', '02', '03', '04', '05']) press(`Dezena ${n}, livre`);
    expect(mockGradientRenders).toBeLessThanOrEqual(5 * 6);
  });
});

describe('painéis da tela Gerar', () => {
  it('só monta o painel de fechamento depois da primeira vez que ele é aberto', () => {
    render(<GenerateScreen />);
    expect(screen.queryByLabelText('Gerar fechamento')).toBeNull();
    expect(screen.getByLabelText('Gerar jogo')).toBeTruthy();

    const beforeOpen = mockGradientRenders;
    press('Fechamento');
    expect(screen.getByLabelText('Gerar fechamento')).toBeTruthy();
    expect(mockGradientRenders).toBeGreaterThan(beforeOpen); // custo pago só ao abrir
  });

  it('abrindo direto no fechamento, o painel de jogo avulso nem é montado', () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ mode: 'closure' });
    render(<GenerateScreen />);
    expect(screen.getByLabelText('Gerar fechamento')).toBeTruthy();
    expect(screen.queryByLabelText('Gerar jogo')).toBeNull();
  });

  it('depois de visitados, os dois permanecem montados e preservam o resultado', () => {
    render(<GenerateScreen />);
    press('Gerar jogo');
    press('Fechamento');
    press('Jogo avulso');
    expect(screen.getByLabelText(/^Dezenas: /)).toBeTruthy();
  });
});
