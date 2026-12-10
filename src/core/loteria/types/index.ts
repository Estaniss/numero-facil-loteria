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
  | 'NOT_ENOUGH_NUMBERS'
  | 'INVALID_POOL_SIZE'
  | 'INVALID_GAMES_COUNT'
  | 'TOO_MANY_GAMES';

export type ValidationResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly code: ValidationErrorCode; readonly message: string };

export interface SingleGameOptions {
  readonly fixed?: readonly number[];
  readonly excluded?: readonly number[];
}

export interface ClosureOptions {
  /** Quantidade de dezenas do pool (inclui as fixas). */
  readonly poolSize: number;
  readonly gamesCount: number;
  readonly fixed?: readonly number[];
  readonly excluded?: readonly number[];
}

export interface NumberFrequency {
  readonly number: number;
  readonly count: number;
}

export interface ClosureBalance {
  /** Menor e maior frequência entre as dezenas variáveis (fixas ficam de fora). */
  readonly minCount: number;
  readonly maxCount: number;
  /** maxCount - minCount. */
  readonly spread: number;
  /** Menor spread matematicamente possível: 0 se a divisão é exata, senão 1. */
  readonly idealSpread: number;
  readonly isOptimal: boolean;
  /** 0 a 1. 1 = equilíbrio ótimo. */
  readonly score: number;
  /** false quando há mais dezenas no pool do que vagas nos jogos. */
  readonly coversAllPool: boolean;
}

export interface ClosureResult {
  readonly pool: readonly number[];
  readonly games: readonly (readonly number[])[];
  /** Frequência de cada dezena do pool, ordenada por dezena. */
  readonly frequencies: readonly NumberFrequency[];
  readonly balance: ClosureBalance;
}

/** Faixa de premiação de um jogo: "pelo menos N acertos", ou "exatamente 0" (Lotomania). */
export type TierRule = 'atLeast' | 'exactly';

export interface TierProbability {
  readonly hits: number;
  /** Probabilidade de um jogo fazer exatamente `hits` acertos. */
  readonly probability: number;
  /** 1 / probability ("1 chance em X"). */
  readonly oneIn: number;
}

export interface SetProbabilityOptions {
  readonly random?: Random;
  /** Número de sorteios simulados (usado só quando o cálculo exato não é viável). */
  readonly trials?: number;
  /** Limite de estados do cálculo exato; acima disso usa simulação. */
  readonly maxExactStates?: number;
}

export interface SetProbabilityAsyncOptions extends SetProbabilityOptions {
  /** Consultado a cada bloco; se retornar true, o cálculo é interrompido (resultado `null`). */
  readonly isCancelled?: () => boolean;
  /** Progresso da simulação, de 0 a 1. */
  readonly onProgress?: (fraction: number) => void;
  /** Como ceder o controle à interface entre blocos (padrão: setTimeout 0). */
  readonly yieldToUI?: () => Promise<void>;
}

export interface SetTierProbability {
  readonly hits: number;
  readonly rule: TierRule;
  /** Chance de pelo menos um jogo do conjunto cair na faixa. */
  readonly probability: number;
  /** Meia-largura do intervalo de 95% (0 no cálculo exato). */
  readonly margin: number;
  readonly method: 'exact' | 'simulation';
  readonly trials?: number;
  /** Limite superior exato: chance individual x quantidade de jogos (ignora a sobreposição). */
  readonly upperBound: number;
}
