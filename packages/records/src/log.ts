// Logging (design section 14): one line of JSON per event, holding only the LogEvent fields.
import type { LogEvent, Logger } from './deps.ts';

export type { LogEvent, Logger } from './deps.ts';

/** The LogEvent fields, in the order they are written. Any other key is dropped (01:16.2, H8). */
export const LOG_FIELDS = ['source', 'kind', 'status', 'durationMs', 'tract', 'countyFips'] as const;

export function serializeEvent(event: LogEvent): string {
  const out: Record<string, unknown> = {};
  for (const field of LOG_FIELDS) {
    const value = event[field];
    if (value !== undefined) out[field] = value;
  }
  return JSON.stringify(out);
}

export const consoleLogger: Logger = {
  log(event: LogEvent): void {
    console.log(serializeEvent(event));
  },
};
