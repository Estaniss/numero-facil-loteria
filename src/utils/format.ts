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

/** "2026-12-09T17:35:00Z" -> "09/12/2026 · 14:35" (horário local, sem depender de Intl). */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(date.getDate())}/${two(date.getMonth() + 1)}/${date.getFullYear()} · ${two(date.getHours())}:${two(date.getMinutes())}`;
}

/** Timestamp em ms -> "14:35" (horário local). */
export function formatClock(timestamp: number): string {
  const date = new Date(timestamp);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
}
