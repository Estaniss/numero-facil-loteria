import { useState } from 'react';

/**
 * Fica true a partir da primeira vez que `active` é true e nunca volta a false.
 * Serve para montar uma parte pesada da tela só quando for usada e mantê-la
 * montada depois (preservando resultado e seleção).
 */
export function useMountedOnce(active: boolean): boolean {
  const [mounted, setMounted] = useState(active);
  if (active && !mounted) setMounted(true);
  return mounted || active;
}
