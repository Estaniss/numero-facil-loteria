import { act, render } from '@testing-library/react-native';

import { TelemetryProvider, useTelemetry } from '../TelemetryContext';

import { FakeTelemetryGateway } from '@/test-utils/fakeTelemetry';

const settle = () =>
  act(async () => {
    await new Promise<void>((resolve) => setImmediate(resolve));
  });

describe('TelemetryProvider', () => {
  it('registra a abertura do app depois de inicializar', async () => {
    const gateway = new FakeTelemetryGateway();
    render(
      <TelemetryProvider gateway={gateway} collectionEnabled>
        {null}
      </TelemetryProvider>,
    );
    await settle();
    expect(gateway.initializeCalls).toEqual([true]);
    expect(gateway.eventNames()).toEqual(['app_open']);
  });

  it('expõe track e recordError aos componentes', async () => {
    const gateway = new FakeTelemetryGateway();
    function Probe() {
      const { track, recordError } = useTelemetry();
      track({ name: 'rewarded_ad_completed' });
      recordError(new Error('x'), 'probe');
      return null;
    }
    render(
      <TelemetryProvider gateway={gateway} collectionEnabled>
        <Probe />
      </TelemetryProvider>,
    );
    await settle();
    expect(gateway.eventNames()).toContain('rewarded_ad_completed');
    expect(gateway.errors[0].context).toBe('probe');
  });

  it('sem Firebase o app segue normalmente', async () => {
    const gateway = new FakeTelemetryGateway();
    gateway.initializeError = new Error('sem google-services.json');
    render(
      <TelemetryProvider gateway={gateway} collectionEnabled>
        {null}
      </TelemetryProvider>,
    );
    await settle();
    expect(gateway.events).toHaveLength(0);
  });

  it('sem provider o contexto é inerte', () => {
    let ok = false;
    function Probe() {
      const t = useTelemetry();
      t.track({ name: 'app_open' });
      t.recordError(new Error('x'));
      ok = true;
      return null;
    }
    render(<Probe />);
    expect(ok).toBe(true);
  });
});
