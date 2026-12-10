import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import { Share } from 'react-native';

import { SingleGamePanel } from '../SingleGamePanel';

import { LOTTERIES } from '@/core/loteria/configs';

const lotofacil = LOTTERIES.lotofacil;

function resultNumbers(): number[] {
  const node = screen.getByLabelText(/^Dezenas: /);
  const label = node.props.accessibilityLabel as string;
  return label
    .replace('Dezenas: ', '')
    .split(', ')
    .map((n) => Number(n));
}

const press = (label: string | RegExp) => fireEvent.press(screen.getByLabelText(label));

describe('SingleGamePanel', () => {
  afterEach(() => jest.restoreAllMocks());

  it('gera um jogo válido e troca o botão para "Gerar novamente"', () => {
    render(<SingleGamePanel lottery={lotofacil} />);
    expect(screen.queryByLabelText(/^Dezenas: /)).toBeNull();
    press('Gerar jogo');
    const first = resultNumbers();
    expect(first).toHaveLength(15);
    expect(new Set(first).size).toBe(15);
    expect(screen.getByLabelText('Gerar novamente')).toBeTruthy();
    expect(screen.getByText('15 dezenas')).toBeTruthy();
  });

  it('gera jogos diferentes ao gerar novamente', () => {
    render(<SingleGamePanel lottery={lotofacil} />);
    press('Gerar jogo');
    const seen = new Set<string>();
    for (let i = 0; i < 8; i++) {
      press('Gerar novamente');
      seen.add(resultNumbers().join(','));
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('respeita dezenas fixas e excluídas', () => {
    render(<SingleGamePanel lottery={lotofacil} />);
    press('Dezena 01, livre');
    press('Dezena 25, livre');
    press('Excluir');
    press('Dezena 02, livre');
    press('Dezena 03, livre');
    expect(screen.getByText(/Fixas: 2 de 15 · Excluídas: 2/)).toBeTruthy();

    press('Gerar jogo');
    for (let i = 0; i < 15; i++) {
      press('Gerar novamente');
      const game = resultNumbers();
      expect(game).toEqual(expect.arrayContaining([1, 25]));
      expect(game).not.toContain(2);
      expect(game).not.toContain(3);
    }
  });

  it('desmarca dezenas e limpa a seleção', () => {
    render(<SingleGamePanel lottery={lotofacil} />);
    press('Dezena 07, livre');
    press('Dezena 07, fixa');
    expect(screen.getByLabelText('Dezena 07, livre')).toBeTruthy();
    press('Dezena 08, livre');
    press('Limpar seleção');
    expect(screen.queryByLabelText('Limpar seleção')).toBeNull();
    expect(screen.getByText(/Fixas: 0 de 15 · Excluídas: 0/)).toBeTruthy();
  });

  it('bloqueia a geração e explica quando há fixas demais', () => {
    render(<SingleGamePanel lottery={lotofacil} />);
    for (let n = 1; n <= 16; n++) press(`Dezena ${String(n).padStart(2, '0')}, livre`);
    expect(screen.getByText(/no máximo 15 dezenas fixas/)).toBeTruthy();
    expect(screen.getByLabelText('Gerar jogo')).toBeDisabled();
    press('Gerar jogo');
    expect(screen.queryByLabelText(/^Dezenas: /)).toBeNull();
  });

  it('bloqueia a geração quando as exclusões não deixam dezenas suficientes', () => {
    render(<SingleGamePanel lottery={lotofacil} />);
    press('Excluir');
    for (let n = 1; n <= 11; n++) press(`Dezena ${String(n).padStart(2, '0')}, livre`);
    expect(screen.getByText(/Restam apenas 14 dezenas/)).toBeTruthy();
    expect(screen.getByLabelText('Gerar jogo')).toBeDisabled();
  });

  it('copia o jogo formatado e mostra "Copiado!"', async () => {
    render(<SingleGamePanel lottery={lotofacil} />);
    press('Gerar jogo');
    const game = resultNumbers();
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Copiar'));
    });
    const text = (Clipboard.setStringAsync as jest.Mock).mock.calls.at(-1)[0] as string;
    expect(text).toContain('Lotofácil — Jogo avulso');
    expect(text).toContain(game.map((n) => String(n).padStart(2, '0')).join(' '));
    expect(screen.getByLabelText('Copiado!')).toBeTruthy();
  });

  it('avisa quando não consegue copiar', async () => {
    (Clipboard.setStringAsync as jest.Mock).mockRejectedValueOnce(new Error('x'));
    render(<SingleGamePanel lottery={lotofacil} />);
    press('Gerar jogo');
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Copiar'));
    });
    expect(screen.getByText('Não foi possível copiar o jogo.')).toBeTruthy();
  });

  it('compartilha o texto do jogo e avisa em caso de erro', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction });
    render(<SingleGamePanel lottery={lotofacil} />);
    press('Gerar jogo');
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Compartilhar'));
    });
    expect(share).toHaveBeenCalledWith({
      message: expect.stringContaining('Número Fácil Loteria\nLotofácil — Jogo avulso'),
    });
    expect(screen.queryByText('Não foi possível compartilhar o jogo.')).toBeNull();

    share.mockRejectedValueOnce(new Error('x'));
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Compartilhar'));
    });
    expect(screen.getByText('Não foi possível compartilhar o jogo.')).toBeTruthy();
  });

  it('funciona na Lotomania (dezena 00, 50 dezenas) e na Quina', () => {
    const { unmount } = render(<SingleGamePanel lottery={LOTTERIES.lotomania} />);
    press('Dezena 00, livre');
    press('Gerar jogo');
    const game = resultNumbers();
    expect(game).toHaveLength(50);
    expect(game).toContain(0);
    unmount();

    render(<SingleGamePanel lottery={LOTTERIES.quina} />);
    press('Gerar jogo');
    expect(resultNumbers()).toHaveLength(5);
  });
});
