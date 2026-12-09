import type { ViewStyle } from 'react-native';

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 16, lg: 22, pill: 999 } as const;

export function shadow(color: string, elevation: number): ViewStyle {
  return {
    shadowColor: color,
    shadowOffset: { width: 0, height: Math.round(elevation / 2) },
    shadowOpacity: 0.35,
    shadowRadius: elevation,
    elevation,
  };
}
