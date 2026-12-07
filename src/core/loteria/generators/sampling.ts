import type { Random } from '../types';

/** Sorteia k itens distintos (Fisher-Yates parcial). Não altera o array original. */
export function sampleDistinct<T>(items: readonly T[], k: number, random: Random): T[] {
  const pool = [...items];
  for (let i = 0; i < k; i++) {
    const j = Math.min(i + Math.floor(random() * (pool.length - i)), pool.length - 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, k);
}
