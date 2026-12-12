import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from './ui/AppText';
import { Button } from './ui/Button';

import { useTelemetry } from '@/contexts/TelemetryContext';
import { colors } from '@/theme';

interface BoundaryProps {
  children: ReactNode;
  onError: (error: Error, componentStack: string) => void;
}

interface BoundaryState {
  failed: boolean;
}

class Boundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError(error, info.componentStack ?? '');
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={styles.root} accessibilityRole="alert">
        <AppText variant="title" style={styles.text}>
          Algo deu errado
        </AppText>
        <AppText variant="body" color={colors.gray} style={styles.text}>
          O aplicativo encontrou um problema inesperado. Seus jogos salvos não foram afetados.
        </AppText>
        <Button label="Tentar novamente" onPress={() => this.setState({ failed: false })} />
      </View>
    );
  }
}

/** Captura erros de renderização, envia ao Crashlytics e oferece tentar de novo. */
export function ErrorBoundary({ children }: { children: ReactNode }) {
  const { recordError } = useTelemetry();
  return (
    <Boundary
      onError={(error, componentStack) =>
        recordError(error, `ErrorBoundary: ${componentStack.trim().split('\n')[0] ?? ''}`)
      }
    >
      {children}
    </Boundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.navy900,
    padding: 24,
    gap: 14,
    justifyContent: 'center',
  },
  text: { textAlign: 'center' },
});
