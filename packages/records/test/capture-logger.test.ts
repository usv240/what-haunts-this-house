import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LogEvent } from '../src/deps.ts';
import { consoleLogger, serializeEvent } from '../src/log.ts';
import { CaptureLogger } from './capture-logger.ts';

afterEach(() => vi.restoreAllMocks());

const flood: LogEvent = { source: 'flood', kind: 'answered', status: 200, durationMs: 412 };
const nri: LogEvent = { source: 'nri', kind: 'timeout', durationMs: 5_000, tract: '22071013400' };

describe('01:16.2 log events', () => {
  it('01:16.2 serializes an event as one line of JSON with the keys in a fixed order', () => {
    expect(serializeEvent({ durationMs: 412, status: 200, kind: 'answered', source: 'flood' })).toBe(
      '{"source":"flood","kind":"answered","status":200,"durationMs":412}',
    );
  });

  it('01:16.2 drops any key that is not a LogEvent field, even if a caller sneaks one in', () => {
    const sneaky = { ...nri, url: 'https://example.org/?address=16%20Other%20Ave', message: 'x' } as LogEvent;
    expect(serializeEvent(sneaky)).toBe('{"source":"nri","kind":"timeout","durationMs":5000,"tract":"22071013400"}');
  });

  it('01:16.2 consoleLogger writes exactly serializeEvent output, one call per event', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    consoleLogger.log(flood);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(serializeEvent(flood));
  });
});

describe('CaptureLogger', () => {
  it('keeps every event in order, and its text is what consoleLogger would have written', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const capture = new CaptureLogger();
    for (const e of [flood, nri]) {
      capture.log(e);
      consoleLogger.log(e);
    }
    expect(capture.events).toEqual([flood, nri]);
    expect(capture.text()).toBe(spy.mock.calls.map((c) => `${String(c[0])}\n`).join(''));
  });
});
