import { createContext, useContext, useEffect, useMemo } from 'react';

import {
  createTelemetry,
  firebaseGateway,
  type Telemetry,
  type TelemetryGateway,
} from '@/services/telemetry';

// Sem provider (ou sem Firebase) a telemetria simplesmente não faz nada.
const INERT: Telemetry = {
  initialize: async () => undefined,
  track: () => undefined,
  recordError: () => undefined,
};

const TelemetryContext = createContext<Telemetry>(INERT);

export function useTelemetry(): Telemetry {
  return useContext(TelemetryContext);
}

interface TelemetryProviderProps {
  children: React.ReactNode;
  gateway?: TelemetryGateway;
  collectionEnabled?: boolean;
}

export function TelemetryProvider({
  children,
  gateway = firebaseGateway,
  collectionEnabled,
}: TelemetryProviderProps) {
  const telemetry = useMemo(
    () => createTelemetry(gateway, { collectionEnabled }),
    [gateway, collectionEnabled],
  );

  useEffect(() => {
    telemetry.track({ name: 'app_open' });
    telemetry.initialize().catch(() => undefined);
  }, [telemetry]);

  return <TelemetryContext.Provider value={telemetry}>{children}</TelemetryContext.Provider>;
}
