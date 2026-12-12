import { createTelemetry } from '..';

import { FakeTelemetryGateway } from '@/test-utils/fakeTelemetry';

describe('createTelemetry', () => {
  it('envia direto depois de inicializar e repassa a opção de coleta', async () => {
    const gateway = new FakeTelemetryGateway();
    const telemetry = createTelemetry(gateway, { collectionEnabled: true });
    await telemetry.initialize();
    telemetry.track({ name: 'lottery_selected', lottery: 'quina' });
    expect(gateway.initializeCalls).toEqual([true]);
    expect(gateway.events).toEqual([{ name: 'lottery_selected', params: { lottery: 'quina' } }]);
  });

  it('a coleta fica desligada em desenvolvimento por padrão', async () => {
    const gateway = new FakeTelemetryGateway();
    await createTelemetry(gateway).initialize(); // __DEV__ é true no Jest
    expect(gateway.initializeCalls).toEqual([false]);
  });

  it('guarda os eventos anteriores à inicialização e os envia em ordem', async () => {
    const gateway = new FakeTelemetryGateway();
    const telemetry = createTelemetry(gateway, { collectionEnabled: true });
    telemetry.track({ name: 'app_open' });
    telemetry.track({ name: 'rewarded_ad_completed' });
    expect(gateway.events).toHaveLength(0);
    await telemetry.initialize();
    expect(gateway.eventNames()).toEqual(['app_open', 'rewarded_ad_completed']);
  });

  it('limita a fila de eventos pendentes', async () => {
    const gateway = new FakeTelemetryGateway();
    const telemetry = createTelemetry(gateway, { collectionEnabled: true });
    for (let i = 0; i < 80; i++) telemetry.track({ name: 'app_open' });
    await telemetry.initialize();
    expect(gateway.events).toHaveLength(50);
  });

  it('sem Firebase: descarta a fila, não envia nada e não lança erro', async () => {
    const gateway = new FakeTelemetryGateway();
    gateway.initializeError = new Error('Firebase não configurado');
    const telemetry = createTelemetry(gateway, { collectionEnabled: true });
    telemetry.track({ name: 'app_open' });
    await expect(telemetry.initialize()).resolves.toBeUndefined();
    telemetry.track({ name: 'app_open' });
    telemetry.recordError(new Error('x'));
    expect(gateway.events).toHaveLength(0);
    expect(gateway.errors).toHaveLength(0);
  });

  it('inicializar de novo não repete a configuração', async () => {
    const gateway = new FakeTelemetryGateway();
    const telemetry = createTelemetry(gateway, { collectionEnabled: true });
    await telemetry.initialize();
    await telemetry.initialize();
    expect(gateway.initializeCalls).toHaveLength(1);
  });

  it('falha ao registrar evento ou erro nunca chega ao app', async () => {
    const gateway = new FakeTelemetryGateway();
    gateway.logError = new Error('falha nativa');
    gateway.recordError = () => {
      throw new Error('falha nativa');
    };
    const telemetry = createTelemetry(gateway, { collectionEnabled: true });
    await telemetry.initialize();
    expect(() => telemetry.track({ name: 'app_open' })).not.toThrow();
    expect(() => telemetry.recordError(new Error('x'), 'ctx')).not.toThrow();
  });

  it('registra erros com contexto e converte valores que não são Error', async () => {
    const gateway = new FakeTelemetryGateway();
    const telemetry = createTelemetry(gateway, { collectionEnabled: true });
    await telemetry.initialize();
    const original = new Error('boom');
    telemetry.recordError(original, 'history.persist');
    telemetry.recordError('texto solto');
    expect(gateway.errors[0]).toEqual({ error: original, context: 'history.persist' });
    expect(gateway.errors[1].error).toBeInstanceOf(Error);
    expect(gateway.errors[1].error.message).toBe('texto solto');
  });
});
