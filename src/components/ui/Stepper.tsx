import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';

import { useHoldRepeat } from '@/hooks/useHoldRepeat';
import { colors, radius } from '@/theme';

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

interface StepButtonProps {
  icon: 'remove' | 'add';
  label: string;
  disabled: boolean;
  onStep: () => void;
}

function StepButton({ icon, label, disabled, onStep }: StepButtonProps) {
  const hold = useHoldRepeat(onStep);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      delayLongPress={350}
      onPress={onStep}
      onLongPress={hold.onLongPress}
      onPressOut={hold.onPressOut}
      style={[styles.button, disabled && styles.disabled]}
    >
      <Ionicons name={icon} size={22} color={colors.gold} />
    </Pressable>
  );
}

/** Contador com − e +; segurar o botão repete a ação. */
export function Stepper({ label, value, min, max, onChange }: StepperProps) {
  // O valor corrente fica numa ref para que passos repetidos em sequência não usem um valor antigo.
  const current = useRef(value);
  useEffect(() => {
    current.current = value;
  }, [value]);

  const step = (delta: number) => {
    const next = Math.min(max, Math.max(min, current.current + delta));
    current.current = next;
    onChange(next);
  };

  return (
    <View style={styles.row}>
      <AppText variant="subtitle" style={styles.label}>
        {label}
      </AppText>
      <View style={styles.controls}>
        <StepButton
          icon="remove"
          label={`Diminuir ${label.toLowerCase()}`}
          disabled={value <= min}
          onStep={() => step(-1)}
        />
        <AppText variant="title" style={styles.value} accessibilityLabel={`${label}: ${value}`}>
          {value}
        </AppText>
        <StepButton
          icon="add"
          label={`Aumentar ${label.toLowerCase()}`}
          disabled={value >= max}
          onStep={() => step(1)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { flex: 1 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  button: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.navy700,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.35 },
  value: { minWidth: 44, textAlign: 'center' },
});
