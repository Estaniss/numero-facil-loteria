import { MAX_CLOSURE_GAMES, formatNumber, totalNumbers } from '../configs';
import { combinationsCount } from '../statistics/combinatorics';
import type {
  ClosureOptions,
  LotteryConfig,
  SingleGameOptions,
  ValidationErrorCode,
  ValidationResult,
} from '../types';

const OK: ValidationResult = { ok: true };

function fail(code: ValidationErrorCode, message: string): ValidationResult {
  return { ok: false, code, message };
}

/** Valida uma lista de dezenas: inteiras, dentro do intervalo e sem repetição. */
export function validateNumberList(
  config: LotteryConfig,
  numbers: readonly number[],
  label: string,
): ValidationResult {
  const seen = new Set<number>();
  for (const n of numbers) {
    if (!Number.isInteger(n)) {
      return fail('INVALID_NUMBER', `${label}: valor inválido.`);
    }
    if (n < config.minNumber || n > config.maxNumber) {
      return fail(
        'OUT_OF_RANGE',
        `${label}: ${formatNumber(n)} está fora do intervalo ${formatNumber(config.minNumber)}–${formatNumber(config.maxNumber)} da ${config.name}.`,
      );
    }
    if (seen.has(n)) {
      return fail('DUPLICATE_NUMBER', `${label}: a dezena ${formatNumber(n)} está repetida.`);
    }
    seen.add(n);
  }
  return OK;
}

/** Valida dezenas fixas e excluídas e a viabilidade de gerar um jogo. */
export function validateSingleGameOptions(
  config: LotteryConfig,
  options: SingleGameOptions = {},
): ValidationResult {
  const fixed = options.fixed ?? [];
  const excluded = options.excluded ?? [];

  const fixedCheck = validateNumberList(config, fixed, 'Dezenas fixas');
  if (!fixedCheck.ok) return fixedCheck;
  const excludedCheck = validateNumberList(config, excluded, 'Dezenas excluídas');
  if (!excludedCheck.ok) return excludedCheck;

  const excludedSet = new Set(excluded);
  const conflict = fixed.find((n) => excludedSet.has(n));
  if (conflict !== undefined) {
    return fail(
      'FIXED_EXCLUDED_CONFLICT',
      `A dezena ${formatNumber(conflict)} não pode ser fixa e excluída ao mesmo tempo.`,
    );
  }

  if (fixed.length > config.picksPerGame) {
    return fail(
      'TOO_MANY_FIXED',
      `A ${config.name} permite no máximo ${config.picksPerGame} dezenas fixas por jogo.`,
    );
  }

  const available = config.maxNumber - config.minNumber + 1 - excluded.length;
  if (available < config.picksPerGame) {
    return fail(
      'NOT_ENOUGH_NUMBERS',
      `Restam apenas ${available} dezenas disponíveis, mas o jogo precisa de ${config.picksPerGame}. Reduza as exclusões.`,
    );
  }
  return OK;
}

/** Valida um fechamento: pool, quantidade de jogos, fixas, excluídas e viabilidade. */
export function validateClosureOptions(
  config: LotteryConfig,
  options: ClosureOptions,
): ValidationResult {
  const { poolSize, gamesCount } = options;
  const fixed = options.fixed ?? [];
  const excluded = options.excluded ?? [];

  const lists = validateSingleGameOptions(config, { fixed, excluded });
  if (!lists.ok && lists.code !== 'NOT_ENOUGH_NUMBERS' && lists.code !== 'TOO_MANY_FIXED') {
    return lists;
  }

  if (fixed.length >= config.picksPerGame) {
    return fail(
      'TOO_MANY_FIXED',
      `No fechamento, use no máximo ${config.picksPerGame - 1} dezenas fixas na ${config.name} para sobrar ao menos uma dezena variável.`,
    );
  }

  const maxPool = totalNumbers(config) - excluded.length;
  if (!Number.isInteger(poolSize) || poolSize < config.picksPerGame || poolSize > maxPool) {
    return fail(
      'INVALID_POOL_SIZE',
      `O pool da ${config.name} deve ter entre ${config.picksPerGame} e ${maxPool} dezenas${excluded.length > 0 ? ' (considerando as exclusões)' : ''}.`,
    );
  }

  if (!Number.isInteger(gamesCount) || gamesCount < 1 || gamesCount > MAX_CLOSURE_GAMES) {
    return fail(
      'INVALID_GAMES_COUNT',
      `A quantidade de jogos deve ser um número inteiro entre 1 e ${MAX_CLOSURE_GAMES}.`,
    );
  }

  const possible = combinationsCount(poolSize - fixed.length, config.picksPerGame - fixed.length);
  if (gamesCount > possible) {
    return fail(
      'TOO_MANY_GAMES',
      `Com esse pool ${possible === 1 ? 'só existe 1 combinação diferente' : `só existem ${possible} combinações diferentes`}. Reduza os jogos ou aumente o pool.`,
    );
  }
  return OK;
}
