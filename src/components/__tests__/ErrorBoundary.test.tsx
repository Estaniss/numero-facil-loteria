import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ErrorBoundary } from '../ErrorBoundary';

import { TelemetryProvider } from '@/contexts/TelemetryContext';
import { FakeTelemetryGateway } from '@/test-utils/fakeTelemetry';

let shouldThrow = true;
function Bomb() {
  if (shouldThrow) throw new Error('quebrou ao renderizar');
  return <Text>tudo certo</Text>;
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    shouldThrow = true;
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('mostra a tela de erro, registra no Crashlytics e permite tentar de novo', async () => {
    const gateway = new FakeTelemetryGateway();
    render(
      <TelemetryProvider gateway={gateway} collectionEnabled>
        <ErrorBoundary>
          <Bomb />
        </ErrorBoundary>
      </TelemetryProvider>,
    );
    expect(screen.getByText('Algo deu errado')).toBeTruthy();
    expect(screen.getByText(/Seus jogos salvos não foram afetados/)).toBeTruthy();
    await screen.findByText('Algo deu errado');
    await new Promise((resolve) => setImmediate(resolve));
    expect(gateway.errors).toHaveLength(1);
    expect(gateway.errors[0].error.message).toBe('quebrou ao renderizar');
    expect(gateway.errors[0].context).toMatch(/^ErrorBoundary:/);

    shouldThrow = false;
    fireEvent.press(screen.getByLabelText('Tentar novamente'));
    expect(screen.getByText('tudo certo')).toBeTruthy();
  });

  it('não interfere quando não há erro', () => {
    shouldThrow = false;
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );
    expect(screen.getByText('tudo certo')).toBeTruthy();
  });
});
