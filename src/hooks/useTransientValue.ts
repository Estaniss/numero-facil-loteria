import { useCallback, useEffect, useRef, useState } from 'react';

/** Valor que se apaga sozinho (ex.: "Copiado!"). O temporizador é limpo ao desmontar. */
export function useTransientValue<T>(durationMs = 2000): [T | null, (value: T) => void] {
  const [value, setValue] = useState<T | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const show = useCallback(
    (next: T) => {
      if (timer.current) clearTimeout(timer.current);
      setValue(next);
      timer.current = setTimeout(() => setValue(null), durationMs);
    },
    [durationMs],
  );

  return [value, show];
}
