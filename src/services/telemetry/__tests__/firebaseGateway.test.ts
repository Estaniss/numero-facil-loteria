import {
  getAnalytics,
  logEvent,
  setAnalyticsCollectionEnabled,
} from '@react-native-firebase/analytics';
import { getApp } from '@react-native-firebase/app';
import {
  getCrashlytics,
  log,
  recordError,
  setCrashlyticsCollectionEnabled,
} from '@react-native-firebase/crashlytics';

import { firebaseGateway } from '..';

beforeEach(() => jest.clearAllMocks());

describe('firebaseGateway', () => {
  it('liga ou desliga a coleta do Analytics e do Crashlytics', async () => {
    await firebaseGateway.initialize(false);
    expect(setAnalyticsCollectionEnabled).toHaveBeenCalledWith({ analytics: true }, false);
    expect(setCrashlyticsCollectionEnabled).toHaveBeenCalledWith({ crashlytics: true }, false);
    await firebaseGateway.initialize(true);
    expect(setAnalyticsCollectionEnabled).toHaveBeenLastCalledWith({ analytics: true }, true);
  });

  it('falha ao inicializar quando o Firebase não está configurado', async () => {
    (getApp as jest.Mock).mockImplementationOnce(() => {
      throw new Error("No Firebase App '[DEFAULT]' has been created");
    });
    await expect(firebaseGateway.initialize(true)).rejects.toThrow('No Firebase App');
  });

  it('registra eventos com os parâmetros', () => {
    firebaseGateway.logEvent('game_saved', { lottery: 'quina', mode: 'single' });
    expect(getAnalytics).toHaveBeenCalled();
    expect(logEvent).toHaveBeenCalledWith({ analytics: true }, 'game_saved', {
      lottery: 'quina',
      mode: 'single',
    });
    firebaseGateway.logEvent('app_open');
    expect(logEvent).toHaveBeenLastCalledWith({ analytics: true }, 'app_open', undefined);
  });

  it('não deixa uma promessa rejeitada do logEvent escapar', async () => {
    (logEvent as jest.Mock).mockReturnValueOnce(Promise.reject(new Error('x')));
    expect(() => firebaseGateway.logEvent('app_open')).not.toThrow();
    await Promise.resolve();
  });

  it('registra o erro no Crashlytics com o contexto como log anterior', () => {
    const error = new Error('falha');
    firebaseGateway.recordError(error, 'history.persist');
    expect(getCrashlytics).toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith({ crashlytics: true }, 'history.persist');
    expect(recordError).toHaveBeenCalledWith({ crashlytics: true }, error);

    (log as jest.Mock).mockClear();
    firebaseGateway.recordError(error);
    expect(log).not.toHaveBeenCalled();
  });
});
