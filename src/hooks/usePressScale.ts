import { useRef } from 'react';
import { Animated } from 'react-native';

/** Feedback de toque: leve redução de escala, com driver nativo. */
export function usePressScale(pressedScale = 0.97) {
  const scale = useRef(new Animated.Value(1)).current;
  const animate = (toValue: number) =>
    Animated.spring(scale, { toValue, useNativeDriver: true, speed: 40, bounciness: 4 }).start();
  return {
    scale,
    onPressIn: () => animate(pressedScale),
    onPressOut: () => animate(1),
  };
}
