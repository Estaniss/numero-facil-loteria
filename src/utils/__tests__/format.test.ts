import { formatHits, formatInteger, formatOneIn } from '../format';
import { parseLottery, parseMode } from '../params';

describe('format', () => {
  it('formata milhares com ponto', () => {
    expect(formatInteger(0)).toBe('0');
    expect(formatInteger(999)).toBe('999');
    expect(formatInteger(1000)).toBe('1.000');
    expect(formatInteger(3268760)).toBe('3.268.760');
  });

  it('trunca o "1 em X" como a Caixa (Lotomania 20 pontos)', () => {
    expect(formatOneIn(11372635.885)).toBe('1 em 11.372.635');
  });

  it('usa singular e plural de acertos', () => {
    expect(formatHits(1)).toBe('1 acerto');
    expect(formatHits(0)).toBe('0 acertos');
    expect(formatHits(15)).toBe('15 acertos');
  });
});

describe('params', () => {
  it('aceita apenas modalidades e tipos conhecidos', () => {
    expect(parseLottery('megasena')).toBe('megasena');
    expect(parseLottery(['quina', 'x'])).toBe('quina');
    expect(parseLottery('outra')).toBeUndefined();
    expect(parseLottery(undefined)).toBeUndefined();
    expect(parseMode('closure')).toBe('closure');
    expect(parseMode('x')).toBeUndefined();
  });
});
