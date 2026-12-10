/** Faixas da maior para a menor; a faixa de 0 acertos (Lotomania) vai por último. */
export function sortTiers<T extends { hits: number }>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => {
    if (a.hits === 0) return 1;
    if (b.hits === 0) return -1;
    return b.hits - a.hits;
  });
}
