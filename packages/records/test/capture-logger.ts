// Capture logger for tests: keeps each event and the exact text consoleLogger would write,
// so privacy properties (P01.22) can scan the real log output.
import type { LogEvent, Logger } from '../src/deps.ts';
import { serializeEvent } from '../src/log.ts';

export class CaptureLogger implements Logger {
  events: LogEvent[] = [];
  lines: string[] = [];

  log(event: LogEvent): void {
    this.events.push(event);
    this.lines.push(serializeEvent(event));
  }

  /** Everything written, one line per event, each ending with a newline. */
  text(): string {
    return this.lines.map((line) => `${line}\n`).join('');
  }
}
