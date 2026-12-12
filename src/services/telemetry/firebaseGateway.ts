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

import type { EventParams, TelemetryGateway } from './types';

/** Implementação real (React Native Firebase). Exige o google-services.json no build. */
export const firebaseGateway: TelemetryGateway = {
  async initialize(collectionEnabled) {
    const app = getApp(); // lança se o Firebase não estiver configurado
    await setAnalyticsCollectionEnabled(getAnalytics(app), collectionEnabled);
    await setCrashlyticsCollectionEnabled(getCrashlytics(), collectionEnabled);
  },

  logEvent(name: string, params?: EventParams) {
    logEvent(getAnalytics(getApp()), name, params ? { ...params } : undefined).catch(
      () => undefined,
    );
  },

  recordError(error, context) {
    const crashlytics = getCrashlytics();
    if (context) log(crashlytics, context);
    recordError(crashlytics, error);
  },
};
