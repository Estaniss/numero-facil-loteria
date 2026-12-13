import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { NumberGrid } from './NumberGrid';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { SegmentedControl } from '../ui/SegmentedControl';

import type { LotteryConfig } from '@/core/loteria/types';
import { colors } from '@/theme';
import {
  EMPTY_SELECTION,
  toggleNumber,
  type NumberSelection,
  type SelectionTool,
} from '@/utils/selection';

const TOOL_OPTIONS = [
  { value: 'fixed', label: 'Fixar', icon: 'lock-closed' },
  { value: 'excluded', label: 'Excluir', icon: 'ban' },
] as const;

const TOOL_HINT: Record<SelectionTool, string> = {
  fixed: 'Dezenas fixas sempre entram no jogo. Toque para marcar ou desmarcar.',
  excluded: 'Dezenas excluídas nunca entram no jogo. Toque para marcar ou desmarcar.',
};

interface NumberSelectionCardProps {
  lottery: LotteryConfig;
  selection: NumberSelection;
  onChange: (selection: NumberSelection) => void;
}

/** Escolha de dezenas fixas e excluídas (compartilhada por jogo avulso e fechamento). */
export function NumberSelectionCard({ lottery, selection, onChange }: NumberSelectionCardProps) {
  const [tool, setTool] = useState<SelectionTool>('fixed');

  // O callback da grade precisa ser estável (senão as 100 dezenas renderizam a cada toque);
  // por isso lê o estado mais recente por uma ref, atualizada antes de qualquer novo toque.
  const latest = useRef({ selection, tool, onChange });
  useLayoutEffect(() => {
    latest.current = { selection, tool, onChange };
  });
  const handleToggle = useCallback((value: number) => {
    const current = latest.current;
    current.onChange(toggleNumber(current.selection, current.tool, value));
  }, []);

  const hasSelection = selection.fixed.length > 0 || selection.excluded.length > 0;

  return (
    <Card>
      <View style={styles.header}>
        <AppText variant="subtitle">Dezenas fixas e excluídas</AppText>
        <AppText variant="caption" color={colors.gray}>
          Fixas: {selection.fixed.length} de {lottery.picksPerGame} · Excluídas:{' '}
          {selection.excluded.length}
        </AppText>
      </View>
      <SegmentedControl options={TOOL_OPTIONS} value={tool} onChange={setTool} />
      <AppText variant="caption" color={colors.gray} style={styles.hint}>
        {TOOL_HINT[tool]}
      </AppText>
      <NumberGrid lottery={lottery} selection={selection} onToggle={handleToggle} />
      {hasSelection && (
        <Button label="Limpar seleção" variant="ghost" onPress={() => onChange(EMPTY_SELECTION)} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { gap: 2, marginBottom: 12 },
  hint: { marginVertical: 10 },
});
