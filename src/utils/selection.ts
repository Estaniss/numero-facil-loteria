export type SelectionTool = 'fixed' | 'excluded';

export interface NumberSelection {
  readonly fixed: readonly number[];
  readonly excluded: readonly number[];
}

export const EMPTY_SELECTION: NumberSelection = { fixed: [], excluded: [] };

/**
 * Alterna uma dezena na lista da ferramenta ativa. Uma dezena nunca é fixa e excluída
 * ao mesmo tempo: marcar em uma lista remove da outra.
 */
export function toggleNumber(
  selection: NumberSelection,
  tool: SelectionTool,
  value: number,
): NumberSelection {
  const other: SelectionTool = tool === 'fixed' ? 'excluded' : 'fixed';
  const current = selection[tool];
  const next = current.includes(value)
    ? current.filter((n) => n !== value)
    : [...current, value].sort((a, b) => a - b);
  return {
    ...selection,
    [tool]: next,
    [other]: selection[other].filter((n) => n !== value),
  } as NumberSelection;
}
