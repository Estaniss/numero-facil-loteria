jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
}));

// Os ícones carregam fonte de forma assíncrona; no teste basta um marcador estático.
jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  const Ionicons = ({ name }) => React.createElement(Text, { testID: `icon-${name}` });
  Ionicons.glyphMap = {};
  return { Ionicons };
});

jest.mock('expo-clipboard', () => ({
  setStringAsync: jest.fn(() => Promise.resolve(true)),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// O cálculo assíncrono das chances tem testes próprios; nas demais suítes ele fica em "calculando".
jest.mock('@/hooks/useSetProbabilities', () => ({
  useSetProbabilities: () => ({
    state: { status: 'loading', progress: null },
    retry: jest.fn(),
  }),
}));
