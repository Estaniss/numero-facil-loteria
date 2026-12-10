import * as Clipboard from 'expo-clipboard';
import { Share } from 'react-native';

import { copyToClipboard, formatSingleGame, shareText } from '..';

import { LOTTERIES } from '@/core/loteria/configs';

describe('formatSingleGame', () => {
  it('inclui app, modalidade, tipo e dezenas com dois dígitos', () => {
    expect(formatSingleGame(LOTTERIES.megasena, [3, 12, 25, 41, 50, 60])).toBe(
      'Número Fácil Loteria\nMega-Sena — Jogo avulso\n\n03 12 25 41 50 60',
    );
  });

  it('mantém jogos de até 20 dezenas em uma linha (Lotofácil)', () => {
    const game = Array.from({ length: 15 }, (_, i) => i + 1);
    const lines = formatSingleGame(LOTTERIES.lotofacil, game).split('\n');
    expect(lines).toHaveLength(4);
    expect(lines[3]).toBe('01 02 03 04 05 06 07 08 09 10 11 12 13 14 15');
  });

  it('quebra a Lotomania em linhas de 10 e preserva a dezena 00', () => {
    const game = Array.from({ length: 50 }, (_, i) => i * 2);
    const lines = formatSingleGame(LOTTERIES.lotomania, game).split('\n');
    expect(lines.slice(3)).toHaveLength(5);
    expect(lines[3]).toBe('00 02 04 06 08 10 12 14 16 18');
  });
});

describe('copyToClipboard / shareText', () => {
  afterEach(() => jest.restoreAllMocks());

  it('copia e informa sucesso ou falha', async () => {
    await expect(copyToClipboard('abc')).resolves.toBe(true);
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('abc');
    (Clipboard.setStringAsync as jest.Mock).mockRejectedValueOnce(new Error('x'));
    await expect(copyToClipboard('abc')).resolves.toBe(false);
  });

  it('distingue compartilhado, cancelado e erro', async () => {
    const share = jest.spyOn(Share, 'share');
    share.mockResolvedValueOnce({ action: Share.sharedAction });
    await expect(shareText('t')).resolves.toBe('shared');
    share.mockResolvedValueOnce({ action: Share.dismissedAction });
    await expect(shareText('t')).resolves.toBe('dismissed');
    share.mockRejectedValueOnce(new Error('x'));
    await expect(shareText('t')).resolves.toBe('error');
  });
});
