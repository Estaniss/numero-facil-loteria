import { toLogEvent, type TelemetryEvent } from './events';
import type { TelemetryGateway } from './types';

const MAX_QUEUED_EVENTS = 50;

export interface Telemetry {
  initialize(): Promise<void>;
  track(event: TelemetryEvent): void;
  /** Registra um erro tratado (não fatal) no Crashlytics. Nunca lança. */
  recordError(error: unknown, context?: string): void;
}

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}

interface TelemetryOptions {
  /** Coleta de dados ligada? Por padrão, só fora do modo de desenvolvimento. */
  collectionEnabled?: boolean;
}

/**
 * Camada segura sobre o gateway: eventos feitos antes da inicialização ficam numa fila curta
 * e, se o Firebase não estiver disponível, tudo vira silenciosamente um "não faz nada".
 * Nenhuma funcionalidade do app depende dela.
 */
export function createTelemetry(
  gateway: TelemetryGateway,
  { collectionEnabled = !__DEV__ }: TelemetryOptions = {},
): Telemetry {
  let state: 'pending' | 'active' | 'disabled' = 'pending';
  let queue: TelemetryEvent[] = [];

  const send = (event: TelemetryEvent) => {
    try {
      const { name, params } = toLogEvent(event);
      gateway.logEvent(name, params);
    } catch {
      // telemetria nunca interrompe o app
    }
  };

  return {
    async initialize() {
      if (state !== 'pending') return;
      try {
        await gateway.initialize(collectionEnabled);
        state = 'active';
        queue.forEach(send);
      } catch {
        state = 'disabled';
      } finally {
        queue = [];
      }
    },

    track(event) {
      if (state === 'active') send(event);
      else if (state === 'pending' && queue.length < MAX_QUEUED_EVENTS) queue.push(event);
    },

    recordError(error, context) {
      if (state === 'disabled') return;
      try {
        gateway.recordError(toError(error), context);
      } catch {
        // idem
      }
    },
  };
}
