// Injected dependencies (design section 4). Production code never reads the real clock,
// the network or the console except through these interfaces, so tests can pass fakes.
import type { SourceId } from './types.ts';

export interface Clock {
  /** Milliseconds since the epoch. */
  now(): number;
  /** Resolves after `ms`. Rejects with an AbortError if `signal` aborts first. A sleep of 0 or less resolves at once. */
  sleep(ms: number, signal?: AbortSignal): Promise<void>;
}

export interface HttpResponse {
  status: number;
  json: unknown;
}

export interface HttpClient {
  /** GET only. Rejects with NetworkError on a transport failure or a body that is not JSON, and with an AbortError when aborted. */
  get(url: string, init: { signal: AbortSignal }): Promise<HttpResponse>;
}

/**
 * A transport failure or an unparseable body. Its message is fixed and never holds the URL,
 * because the URL holds the point, ZIP5 or the address (01:16.3).
 */
export class NetworkError extends Error {
  constructor() {
    super('network error');
    this.name = 'NetworkError';
  }
}

/** The error a sleep or a call rejects with when its signal aborts. */
export function abortError(): Error {
  const e = new Error('The operation was aborted.');
  e.name = 'AbortError';
  return e;
}

export type LogKind =
  | 'answered'
  | 'no-data'
  | 'timeout'
  | 'error'
  | 'skipped'
  | 'pending'
  | 'cache-hit'
  | 'rate-limited'
  | 'honesty-fallback';

/**
 * One log line (01:16.2). There is no free-text field, so a log line cannot carry an address,
 * a URL, a ZIP code or an IP (H8). serializeEvent also drops any other key at run time.
 */
export interface LogEvent {
  source: SourceId | 'nearby' | 'records-route' | 'claims-route';
  kind: LogKind;
  /** HTTP status. */
  status?: number;
  durationMs?: number;
  /** 11 digits. */
  tract?: string;
  /** 5 digits. */
  countyFips?: string;
}

export interface Logger {
  log(event: LogEvent): void;
}

export interface ServiceDeps {
  clock: Clock;
  http: HttpClient;
  logger: Logger;
  /** SALT_BYTES random bytes, made once at process start (01:17.8). */
  salt: Uint8Array;
}
