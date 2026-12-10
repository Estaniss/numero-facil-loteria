import { useCallback, useEffect, useRef } from 'react';

/**
 * Repete `action` enquanto o botão é mantido pressionado.
 * Use `onLongPress` para iniciar e `onPressOut` para parar; o toque simples fica com `onPress`.
 */
export function useHoldRepeat(action: () => void, intervalMs = 90) {
  const latest = useRef(action);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  useEffect(() => {
    latest.current = action;
  });

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = undefined;
  }, []);

  const start = useCallback(() => {
    stop();
    latest.current();
    timer.current = setInterval(() => latest.current(), intervalMs);
  }, [intervalMs, stop]);

  useEffect(() => stop, [stop]);

  return { onLongPress: start, onPressOut: stop };
}
