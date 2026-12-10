import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';

import { ClosurePanel } from '../ClosurePanel';

import { LOTTERIES } from '@/core/loteria/configs';

const press = (label: string | RegExp) => fireEvent.press(screen.getByLabelText(label));
const pressTimes = (label: string, times: number) => {
  for (let i = 0; i < times; i++) press(label);
};

function gameNumbers(index: number): number[] {
  const node = screen.getByLabelText(new RegExp(`^Jogo ${index}\\. Dezenas: `));
  return (node.props.accessibilityLabel as string).split('Dezenas: ')[1].split(', ').map(Number);
}

describe('ClosurePanel', () => {
  afterEach(() => jest.restoreAllMocks());

  it('começa com os exemplos da spec e gera o fechamento da Lotofácil', () => {
    render(<ClosurePanel lottery={LOTTERIES.lotofacil} />);
    expect(screen.getByLabelText('Dezenas no pool: 18')).toBeTruthy();
    expect(screen.getByLabelText('Jogos: 5')).toBeTruthy();
    expect(screen.queryByText('Seu fechamento')).toBeNull();

    press('Gerar fechamento');
    expect(screen.getByText('Seu fechamento')).toBeTruthy();
    expect(screen.getByText('5 jogos · pool de 18 dezenas')).toBeTruthy();
    const keys = new Set<string>();
    for (let i = 1; i <= 5; i++) {
      const game = gameNumbers(i);
      expect(game).toHaveLength(15);
      keys.add(game.join(','));
    }
    expect(keys.size).toBe(5);
    expect(screen.getByText('Equilíbrio ótimo')).toBeTruthy();
    expect(screen.getByLabelText('Gerar novamente')).toBeTruthy();
  });

  it('Mega-Sena 10/5: cada dezena aparece 3 vezes e a frequência é exibida', () => {
    render(<ClosurePanel lottery={LOTTERIES.megasena} />);
    press('Gerar fechamento');
    expect(screen.getByText('Cada dezena variável aparece 3 vezes.')).toBeTruthy();
    expect(screen.getAllByLabelText(/^Dezena \d\d: 3 jogos$/)).toHaveLength(10);
    expect(screen.getByLabelText('Equilíbrio ótimo, 100%')).toBeTruthy();
  });

  it('mostra as chances do conjunto abaixo do equilíbrio, com a esperança de jogos premiados', () => {
    render(<ClosurePanel lottery={LOTTERIES.megasena} />);
    press('Gerar fechamento');
    expect(screen.getByText('Chances do conjunto')).toBeTruthy();
    expect(screen.getByText('Jogos premiados esperados')).toBeTruthy();
    expect(screen.getByText(/ de 5$/)).toBeTruthy();
    expect(screen.getByLabelText('Calculando as chances do conjunto')).toBeTruthy();
  });

  it('respeita fixas e excluídas e mostra as fixas nos jogos', () => {
    render(<ClosurePanel lottery={LOTTERIES.megasena} />);
    press('Dezena 07, livre');
    press('Excluir');
    press('Dezena 60, livre');
    press('Gerar fechamento');
    for (let i = 1; i <= 5; i++) {
      const game = gameNumbers(i);
      expect(game).toContain(7);
      expect(game).not.toContain(60);
    }
    expect(screen.getByLabelText('Dezena 07: 5 jogos')).toBeTruthy();
    expect(screen.queryByLabelText(/^Dezena 60: /)).toBeNull();
  });

  it('ajusta o pool e a quantidade de jogos', () => {
    render(<ClosurePanel lottery={LOTTERIES.quina} />);
    pressTimes('Aumentar dezenas no pool', 2);
    pressTimes('Diminuir jogos', 2);
    press('Gerar fechamento');
    expect(screen.getByText('3 jogos · pool de 10 dezenas')).toBeTruthy();
  });

  it('bloqueia configuração impossível e explica o motivo', () => {
    render(<ClosurePanel lottery={LOTTERIES.megasena} />);
    pressTimes('Diminuir dezenas no pool', 4); // pool 6 => só 1 combinação
    expect(screen.getByText(/só existe 1 combinação diferente/)).toBeTruthy();
    expect(screen.getByLabelText('Gerar fechamento')).toBeDisabled();
    pressTimes('Diminuir jogos', 4);
    expect(screen.queryByText(/só existe 1 combinação/)).toBeNull();
    expect(screen.getByLabelText('Gerar fechamento')).toBeEnabled();
  });

  it('exclusões reduzem o limite do pool', () => {
    render(<ClosurePanel lottery={LOTTERIES.lotofacil} />);
    press('Excluir');
    for (let n = 1; n <= 10; n++) press(`Dezena ${String(n).padStart(2, '0')}, livre`);
    // 25 - 10 excluídas = 15 disponíveis: o pool exibido cai de 18 para 15
    expect(screen.getByLabelText('Dezenas no pool: 15')).toBeTruthy();
    expect(screen.getByLabelText('Aumentar dezenas no pool')).toBeDisabled();
    pressTimes('Diminuir jogos', 4); // só existe 1 combinação com pool 15
    press('Gerar fechamento');
    expect(screen.getByText('1 jogo · pool de 15 dezenas')).toBeTruthy();
  });

  it('avisa quando o pool não cabe nos jogos', () => {
    render(<ClosurePanel lottery={LOTTERIES.lotofacil} />);
    pressTimes('Aumentar dezenas no pool', 7); // pool 25 com 5 jogos de 15 = 75 vagas, cabe
    pressTimes('Diminuir jogos', 4); // 1 jogo de 15 para pool 25: não cobre
    press('Gerar fechamento');
    expect(screen.getByText(/algumas dezenas ficam de fora/)).toBeTruthy();
  });

  it('mostra só 10 jogos por vez e expande sob demanda', () => {
    render(<ClosurePanel lottery={LOTTERIES.lotofacil} />);
    pressTimes('Aumentar jogos', 7); // 12 jogos
    press('Gerar fechamento');
    expect(screen.queryByLabelText(/^Jogo 11\./)).toBeNull();
    press('Mostrar todos os 12 jogos');
    expect(screen.getByLabelText(/^Jogo 12\./)).toBeTruthy();
    press('Mostrar menos');
    expect(screen.queryByLabelText(/^Jogo 11\./)).toBeNull();
  });

  it('copia o fechamento completo', async () => {
    render(<ClosurePanel lottery={LOTTERIES.megasena} />);
    press('Gerar fechamento');
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Copiar'));
    });
    const text = (Clipboard.setStringAsync as jest.Mock).mock.calls.at(-1)[0] as string;
    expect(text).toContain('Mega-Sena — Fechamento');
    expect(text).toContain('Pool de 10 dezenas · 5 jogos');
    expect(text).toContain('Jogo 05:');
    expect(screen.getByLabelText('Copiado!')).toBeTruthy();
  });

  it('funciona na Lotomania (pool 60, jogos de 50 dezenas)', () => {
    render(<ClosurePanel lottery={LOTTERIES.lotomania} />);
    expect(screen.getByLabelText('Dezenas no pool: 60')).toBeTruthy();
    press('Gerar fechamento');
    expect(gameNumbers(1)).toHaveLength(50);
    expect(screen.getByText('5 jogos · pool de 60 dezenas')).toBeTruthy();
  });
});
