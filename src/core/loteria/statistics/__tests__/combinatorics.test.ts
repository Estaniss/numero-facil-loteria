import { combinationsCount } from '..';

describe('combinationsCount', () => {
  it('calcula os totais oficiais das loterias', () => {
    expect(combinationsCount(25, 15)).toBe(3268760);
    expect(combinationsCount(60, 6)).toBe(50063860);
    expect(combinationsCount(80, 5)).toBe(24040016);
  });

  it('trata casos de borda', () => {
    expect(combinationsCount(5, 0)).toBe(1);
    expect(combinationsCount(5, 5)).toBe(1);
    expect(combinationsCount(5, 6)).toBe(0);
    expect(combinationsCount(5, -1)).toBe(0);
    expect(combinationsCount(5.5, 2)).toBe(0);
  });

  it('satura em vez de perder precisão em valores gigantes', () => {
    expect(combinationsCount(100, 50)).toBe(Number.MAX_SAFE_INTEGER);
  });
});
