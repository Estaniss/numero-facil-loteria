/**
 * C(n, k), saturando em Number.MAX_SAFE_INTEGER quando o valor real é maior.
 * Cada passo da multiplicação é exato (resultado parcial é sempre inteiro).
 * Retorna 0 para k < 0 ou k > n.
 */
export function combinationsCount(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k) || k < 0 || k > n) return 0;
  const m = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= m; i++) {
    const factor = n - m + i;
    if (result > Number.MAX_SAFE_INTEGER / factor) return Number.MAX_SAFE_INTEGER;
    result = (result * factor) / i;
  }
  return result;
}
