export type EventParams = Readonly<Record<string, string | number>>;

/** Porta de entrada da telemetria (Firebase na produção, falso nos testes). */
export interface TelemetryGateway {
  /** Liga ou desliga a coleta. Lança erro se o Firebase não estiver configurado. */
  initialize(collectionEnabled: boolean): Promise<void>;
  logEvent(name: string, params?: EventParams): void;
  recordError(error: Error, context?: string): void;
}
