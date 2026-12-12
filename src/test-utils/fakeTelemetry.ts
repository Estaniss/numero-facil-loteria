import type { EventParams, TelemetryGateway } from '@/services/telemetry';

/** Gateway de telemetria que apenas registra o que recebeu. */
export class FakeTelemetryGateway implements TelemetryGateway {
  initializeCalls: boolean[] = [];
  events: { name: string; params?: EventParams }[] = [];
  errors: { error: Error; context?: string }[] = [];
  initializeError: Error | null = null;
  logError: Error | null = null;

  async initialize(collectionEnabled: boolean): Promise<void> {
    this.initializeCalls.push(collectionEnabled);
    if (this.initializeError) throw this.initializeError;
  }

  logEvent(name: string, params?: EventParams): void {
    if (this.logError) throw this.logError;
    this.events.push({ name, params });
  }

  recordError(error: Error, context?: string): void {
    this.errors.push({ error, context });
  }

  eventNames(): string[] {
    return this.events.map((event) => event.name);
  }

  find(name: string) {
    return this.events.filter((event) => event.name === name);
  }
}
