import { fireEvent, render, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import GenerateScreen from '@/app/(tabs)/gerar';
import HomeScreen from '@/app/(tabs)/index';
import MyGamesScreen from '@/app/(tabs)/meus-jogos';
import AboutScreen from '@/app/(tabs)/sobre';
import { DISCLAIMER } from '@/constants/texts';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
}));

const navigate = router.navigate as jest.Mock;
const mockParams = useLocalSearchParams as jest.Mock;

beforeEach(() => {
  navigate.mockClear();
  mockParams.mockReturnValue({});
});

describe('Início', () => {
  it('mostra as quatro loterias e o estado vazio de jogos salvos', () => {
    render(<HomeScreen />);
    for (const name of ['Lotofácil', 'Mega-Sena', 'Quina', 'Lotomania']) {
      expect(screen.getByLabelText(name)).toBeTruthy();
    }
    expect(screen.getByText('Nenhum jogo salvo ainda')).toBeTruthy();
  });

  it('abre a aba Gerar com a modalidade ou o tipo escolhidos', () => {
    render(<HomeScreen />);
    fireEvent.press(screen.getByLabelText('Mega-Sena'));
    expect(navigate).toHaveBeenLastCalledWith({
      pathname: '/gerar',
      params: expect.objectContaining({ lottery: 'megasena' }),
    });
    fireEvent.press(screen.getByLabelText('Fechamento'));
    expect(navigate).toHaveBeenLastCalledWith({
      pathname: '/gerar',
      params: expect.objectContaining({ mode: 'closure' }),
    });
    fireEvent.press(screen.getByLabelText('Jogo avulso'));
    expect(navigate).toHaveBeenLastCalledWith({
      pathname: '/gerar',
      params: expect.objectContaining({ mode: 'single' }),
    });
    fireEvent.press(screen.getByLabelText('Gerar jogos'));
    expect(navigate).toHaveBeenCalledTimes(4);
  });
});

describe('Gerar', () => {
  it('começa em Lotofácil e troca as chances ao escolher outra modalidade', () => {
    render(<GenerateScreen />);
    expect(screen.getByText('1 em 3.268.760')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Mega-Sena'));
    expect(screen.getByText('1 em 50.063.860')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Lotomania'));
    expect(screen.getAllByText('1 em 11.372.635')).toHaveLength(2); // 20 e 0 acertos
  });

  it('alterna a descrição entre jogo avulso e fechamento', () => {
    render(<GenerateScreen />);
    expect(screen.getByText(/combinação aleatória/)).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Fechamento'));
    expect(screen.getByText(/Não garante premiação/)).toBeTruthy();
  });

  it('respeita os parâmetros recebidos da tela inicial e ignora valores inválidos', () => {
    mockParams.mockReturnValue({ lottery: 'quina', mode: 'closure', ts: '1' });
    render(<GenerateScreen />);
    expect(screen.getByText('1 em 24.040.016')).toBeTruthy();
    expect(screen.getByText(/Não garante premiação/)).toBeTruthy();
  });

  it('mantém os dois tipos de geração montados ao alternar entre eles', () => {
    render(<GenerateScreen />);
    fireEvent.press(screen.getByLabelText('Gerar jogo'));
    expect(screen.getByLabelText(/^Dezenas: /)).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Fechamento'));
    expect(screen.getByLabelText('Gerar fechamento')).toBeTruthy();
    expect(screen.queryByLabelText('Gerar jogo')).toBeNull(); // painel do avulso fica oculto
    fireEvent.press(screen.getByLabelText('Gerar fechamento'));
    expect(screen.getByText('Seu fechamento')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Jogo avulso'));
    expect(screen.getByLabelText(/^Dezenas: /)).toBeTruthy(); // resultado anterior preservado
    expect(screen.queryByText('Seu fechamento')).toBeNull();
  });

  it('cai no padrão com parâmetros inválidos', () => {
    mockParams.mockReturnValue({ lottery: 'xyz', mode: 'abc' });
    render(<GenerateScreen />);
    expect(screen.getByText('1 em 3.268.760')).toBeTruthy();
  });
});

describe('Meus jogos e Sobre', () => {
  it('Meus jogos mostra o estado vazio', () => {
    render(<MyGamesScreen />);
    expect(screen.getByText('Nenhum jogo salvo ainda')).toBeTruthy();
  });

  it('Sobre exibe o aviso de responsabilidade exato da spec', () => {
    render(<AboutScreen />);
    expect(screen.getByText(DISCLAIMER)).toBeTruthy();
    expect(DISCLAIMER).toBe(
      'O Número Fácil Loteria é uma ferramenta de geração e organização de combinações numéricas. Não possui vínculo com a Caixa Econômica Federal, não prevê resultados e não aumenta as probabilidades matemáticas de premiação. Jogue com responsabilidade.',
    );
  });
});
