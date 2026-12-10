import { EMPTY_SELECTION, toggleNumber } from '../selection';

describe('toggleNumber', () => {
  it('marca e desmarca dezenas fixas, mantendo a lista ordenada', () => {
    let s = toggleNumber(EMPTY_SELECTION, 'fixed', 9);
    s = toggleNumber(s, 'fixed', 3);
    expect(s.fixed).toEqual([3, 9]);
    s = toggleNumber(s, 'fixed', 9);
    expect(s.fixed).toEqual([3]);
  });

  it('uma dezena não é fixa e excluída ao mesmo tempo', () => {
    let s = toggleNumber(EMPTY_SELECTION, 'fixed', 5);
    s = toggleNumber(s, 'excluded', 5);
    expect(s).toEqual({ fixed: [], excluded: [5] });
    s = toggleNumber(s, 'fixed', 5);
    expect(s).toEqual({ fixed: [5], excluded: [] });
  });

  it('não altera o objeto original', () => {
    const original = { fixed: [1], excluded: [2] };
    toggleNumber(original, 'fixed', 2);
    expect(original).toEqual({ fixed: [1], excluded: [2] });
  });
});
