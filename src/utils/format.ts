/** 3268760 -> "3.268.760" (sem depender de Intl). */
export function formatInteger(value: number): string {
  return Math.floor(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** A Caixa divulga "1 em X" truncado. */
export function formatOneIn(value: number): string {
  return `1 em ${formatInteger(value)}`;
}

export function formatHits(hits: number): string {
  return hits === 1 ? '1 acerto' : `${hits} acertos`;
}
