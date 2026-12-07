export type LotteryId = 'lotofacil' | 'megasena' | 'quina' | 'lotomania';

export interface LotteryConfig {
  readonly id: LotteryId;
  readonly name: string;
  readonly minNumber: number;
  readonly maxNumber: number;
  /** Dezenas marcadas por jogo. */
  readonly picksPerGame: number;
  /** Dezenas sorteadas no concurso. */
  readonly drawSize: number;
  /** Faixas de premiação, em número de acertos. */
  readonly prizeTiers: readonly number[];
}

/** Fonte de aleatoriedade: retorna um número em [0, 1). Injetável para testes. */
export type Random = () => number;

export type ValidationErrorCode =
  | 'INVALID_NUMBER'
  | 'OUT_OF_RANGE'
  | 'DUPLICATE_NUMBER'
  | 'FIXED_EXCLUDED_CONFLICT'
  | 'TOO_MANY_FIXED'
  | 'NOT_ENOUGH_NUMBERS';

export type ValidationResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly code: ValidationErrorCode; readonly message: string };

export interface SingleGameOptions {
  readonly fixed?: readonly number[];
  readonly excluded?: readonly number[];
}
