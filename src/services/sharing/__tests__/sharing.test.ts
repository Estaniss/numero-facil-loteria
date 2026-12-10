import * as Clipboard from 'expo-clipboard';
import { Share } from 'react-native';

import { copyToClipboard, formatClosure, formatSingleGame, shareText } from '..';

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

describe('formatClosure', () => {
  const result = {
    pool: [1, 2, 3, 4, 5, 6, 7],
    games: [
      [1, 2, 3, 4, 5, 6],
      [1, 2, 3, 4, 5, 7],
    ],
    frequencies: [],
    balance: {
      minCount: 1,
      maxCount: 2,
      spread: 1,
      idealSpread: 1,
      isOptimal: true,
      score: 1,
      coversAllPool: true,
    },
  };

  it('lista pool, fixas e todos os jogos numerados', () => {
    expect(formatClosure(LOTTERIES.megasena, result, [1])).toBe(
      [
        'Número Fácil Loteria',
        'Mega-Sena — Fechamento',
        'Pool de 7 dezenas · 2 jogos',
        'Fixas: 01',
        '',
        'Jogo 01: 01 02 03 04 05 06',
        '',
        'Jogo 02: 01 02 03 04 05 07',
        '',
        'Jogue com responsabilidade.',
      ].join('\n'),
    );
  });

  it('omite a linha de fixas quando não há e quebra jogos longos (Lotomania)', () => {
    const long = {
      ...result,
      pool: Array.from({ length: 60 }, (_, i) => i),
      games: [Array.from({ length: 50 }, (_, i) => i)],
    };
    const text = formatClosure(LOTTERIES.lotomania, long);
    expect(text).not.toContain('Fixas:');
    expect(text).toContain('Pool de 60 dezenas · 1 jogo\n');
    expect(text).toContain('Jogo 01:\n00 01 02 03 04 05 06 07 08 09\n10 11');
  });
});
