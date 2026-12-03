// Spec 05 task 2.1: the words route caps its input and its model calls (05:3.1, 05:3.2, P05.5).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { createLimiters } from '../src/handlers.ts';
import { WINDOW_SECONDS, WORDS_PER_INSTANCE } from '../src/limits.ts';
import { tooManyOnInstance } from '../src/messages.ts';
import { handleWordsRoute, MAX_WORDS_BYTES, MAX_WORDS_ITEMS, type ModelClient, type WordsItem } from '../src/words.ts';
import { CaptureLogger } from './capture-logger.ts';
import { FakeClock } from './fake-clock.ts';

function item(i: number, pad = 0): WordsItem {
  return { id: `hazard:${i}`, source: 'nri', scope: 'tract', line: `Template ${'x'.repeat(pad)}.`, record: { rating: 'Very High' } };
}

function counting(): ModelClient & { calls: number } {
  const m = {
    calls: 0,
    async converse() {
      m.calls++;
      return '{}';
    },
  };
  return m;
}

function post(items: WordsItem[], ip = '198.51.100.1') {
  return { method: 'POST', headers: { 'x-forwarded-for': ip }, bodyText: JSON.stringify({ items }) };
}

describe('words route caps', () => {
  it('05:3.1 the caps are 8,192 bytes and 21 items, the most findings one house can have', () => {
    expect(MAX_WORDS_BYTES).toBe(8_192);
    expect(MAX_WORDS_ITEMS).toBe(21);
    expect(WORDS_PER_INSTANCE).toBe(1);
  });

  it('05:3.1 a body over MAX_WORDS_BYTES gets 400 and no model call', async () => {
    const model = counting();
    const limits = createLimiters(new FakeClock(0), new Uint8Array(16), new CaptureLogger());
    const big = post([item(1, MAX_WORDS_BYTES)]);
    expect(new TextEncoder().encode(big.bodyText).length).toBeGreaterThan(MAX_WORDS_BYTES);
    expect((await handleWordsRoute(model, limits, big)).status).toBe(400);
    expect(model.calls).toBe(0);
  });

  it('05:3.1 more than MAX_WORDS_ITEMS items gets 400 and no model call', async () => {
    const model = counting();
    const limits = createLimiters(new FakeClock(0), new Uint8Array(16), new CaptureLogger());
    const many = Array.from({ length: MAX_WORDS_ITEMS + 1 }, (_, i) => item(i));
    expect((await handleWordsRoute(model, limits, post(many))).status).toBe(400);
    expect(model.calls).toBe(0);
    expect((await handleWordsRoute(model, limits, post(many.slice(0, MAX_WORDS_ITEMS)))).status).toBe(200);
    expect(model.calls).toBe(1);
  });

  it('05:3.2 a second words request on one instance in the same window gets 429 and no model call, from any client', async () => {
    const clock = new FakeClock(0);
    const model = counting();
    const limits = createLimiters(clock, new Uint8Array(16), new CaptureLogger());
    expect((await handleWordsRoute(model, limits, post([item(1)], '198.51.100.1'))).status).toBe(200);
    const second = await handleWordsRoute(model, limits, post([item(1)], '198.51.100.2'));
    expect(second.status).toBe(429);
    expect(second.json).toEqual({ message: tooManyOnInstance(WINDOW_SECONDS) });
    expect(model.calls).toBe(1);
    await clock.advance(WINDOW_SECONDS * 1000);
    expect((await handleWordsRoute(model, limits, post([item(1)], '198.51.100.3'))).status).toBe(200);
    expect(model.calls).toBe(2);
  });

  it('P05.5: for any requests at any times, model calls stay within WORDS_PER_INSTANCE per fixed window and never follow an oversize body', async () => {
    const req = fc.record({
      gapMs: fc.integer({ min: 0, max: 90_000 }),
      kind: fc.constantFrom('ok', 'big', 'many', 'empty'),
      ip: fc.integer({ min: 1, max: 254 }),
    });
    await fc.assert(
      fc.asyncProperty(fc.array(req, { minLength: 1, maxLength: 40 }), async (reqs) => {
        const clock = new FakeClock(0);
        const model = counting();
        const limits = createLimiters(clock, new Uint8Array(16), new CaptureLogger());
        const callTimes: number[] = [];
        for (const r of reqs) {
          await clock.advance(r.gapMs);
          const items =
            r.kind === 'big' ? [item(1, MAX_WORDS_BYTES)] : r.kind === 'many' ? Array.from({ length: MAX_WORDS_ITEMS + 1 }, (_, i) => item(i)) : r.kind === 'empty' ? [] : [item(1)];
          const before = model.calls;
          await handleWordsRoute(model, limits, post(items, `198.51.100.${r.ip}`));
          const called = model.calls - before;
          if (r.kind !== 'ok') expect(called).toBe(0);
          for (let i = 0; i < called; i++) callTimes.push(clock.now());
        }
        // Fixed windows: any WORDS_PER_INSTANCE + 1 calls in a row span at least one whole window.
        for (let i = 0; i + WORDS_PER_INSTANCE < callTimes.length; i++) {
          expect(callTimes[i + WORDS_PER_INSTANCE]! - callTimes[i]!).toBeGreaterThanOrEqual(WINDOW_SECONDS * 1000);
        }
      }),
      { numRuns: 200 },
    );
  });
});
