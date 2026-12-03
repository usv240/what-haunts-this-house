// Tasks 6.1, 7.1, 7.2 and 16.1: callWithBudget, MemoryCache and sha256Hex.
import { createHash } from 'node:crypto';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { callWithBudget } from '../src/budget.ts';
import { MemoryCache } from '../src/cache.ts';
import { abortError, NetworkError } from '../src/deps.ts';
import { CACHE_MAX_ENTRIES, CACHE_TTL_MS, RETRY_MIN_REMAINING_MS } from '../src/limits.ts';
import { sha256Hex } from '../src/sha256.ts';
import type { SourceResult } from '../src/types.ts';
import { FakeClock } from './fake-clock.ts';

const retryable = (e: unknown): boolean => e instanceof NetworkError;

function slowAttempt(clock: FakeClock, ms: number, outcome: 'ok' | 'network-error') {
  let calls = 0;
  const attempt = async (signal: AbortSignal): Promise<string> => {
    calls++;
    await clock.sleep(ms, signal);
    if (signal.aborted) throw abortError();
    if (outcome === 'network-error') throw new NetworkError();
    return 'value';
  };
  return { attempt, calls: () => calls };
}

describe('callWithBudget', () => {
  it('01:11.3 a slow attempt is aborted at the per-call budget and gives timeout', async () => {
    const clock = new FakeClock(0);
    const a = slowAttempt(clock, 7_000, 'ok');
    const p = callWithBudget(clock, { perCallMs: 5_000, deadline: 9_000 }, a.attempt, retryable);
    await clock.runAll();
    expect(await p).toEqual({ ok: false, kind: 'timeout' });
    expect(clock.now()).toBe(5_000);
  });

  it('01:11.3 the deadline cuts the per-call budget', async () => {
    const clock = new FakeClock(0);
    const a = slowAttempt(clock, 7_000, 'ok');
    const p = callWithBudget(clock, { perCallMs: 5_000, deadline: 2_000 }, a.attempt, retryable);
    await clock.runAll();
    expect(await p).toEqual({ ok: false, kind: 'timeout' });
    expect(clock.now()).toBe(2_000);
  });

  it('01:11.6 a network error with time left is retried once', async () => {
    const clock = new FakeClock(0);
    const a = slowAttempt(clock, 100, 'network-error');
    const p = callWithBudget(clock, { perCallMs: 5_000, deadline: 9_000 }, a.attempt, retryable);
    await clock.runAll();
    expect(await p).toEqual({ ok: false, kind: 'error' });
    expect(a.calls()).toBe(2);
  });

  it('01:11.6 no retry with less than 1.5 s left', async () => {
    const clock = new FakeClock(0);
    const a = slowAttempt(clock, 4_000, 'network-error');
    const p = callWithBudget(clock, { perCallMs: 5_000, deadline: 9_000 }, a.attempt, retryable);
    await clock.runAll();
    expect(await p).toEqual({ ok: false, kind: 'error' });
    expect(a.calls()).toBe(1);
  });

  it('01:11.6 a non-retryable error is not retried', async () => {
    const clock = new FakeClock(0);
    let calls = 0;
    const p = callWithBudget(
      clock,
      { perCallMs: 5_000, deadline: 9_000 },
      async () => {
        calls++;
        throw new Error('4xx');
      },
      retryable,
    );
    await clock.runAll();
    expect(await p).toEqual({ ok: false, kind: 'error' });
    expect(calls).toBe(1);
  });

  it('P01.16: for any latencies and outcomes there are at most two attempts and nothing ends past the budget', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.record({ ms: fc.integer({ min: 0, max: 12_000 }), fail: fc.boolean() }), { minLength: 2, maxLength: 2 }),
        fc.integer({ min: 1, max: 9_000 }),
        async (steps, deadline) => {
          const clock = new FakeClock(0);
          let n = 0;
          let lastEnd = 0;
          const p = callWithBudget(
            clock,
            { perCallMs: 5_000, deadline },
            async (signal) => {
              const s = steps[Math.min(n++, 1)]!;
              await clock.sleep(s.ms, signal);
              lastEnd = clock.now();
              if (s.fail) throw new NetworkError();
              return 1;
            },
            retryable,
          );
          await clock.runAll();
          const r = await p;
          expect(n).toBeLessThanOrEqual(2);
          expect(lastEnd).toBeLessThanOrEqual(Math.min(5_000, deadline));
          if (r.ok) expect(clock.now()).toBeLessThanOrEqual(Math.min(5_000, deadline));
          if (n === 2) expect(RETRY_MIN_REMAINING_MS).toBeGreaterThan(0);
        },
      ),
      { numRuns: 150 },
    );
  });
});

describe('sha256Hex', () => {
  const node = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');
  it('01:12.3 sha256Hex matches node:crypto on known inputs', () => {
    for (const s of ['', 'abc', 'x'.repeat(1_000), 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64)]) {
      const b = new TextEncoder().encode(s);
      expect(sha256Hex(b)).toBe(node(b));
    }
  });
  it('01:12.3 sha256Hex matches node:crypto on random bytes', () => {
    fc.assert(fc.property(fc.uint8Array({ maxLength: 300 }), (b) => { expect(sha256Hex(b)).toBe(node(b)); }), { numRuns: 200 });
  });
});

describe('MemoryCache', () => {
  it('01:12.3 keys are 64 hex characters and hold no part of the input', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 3 }), (s) => {
        const k = MemoryCache.key('geocoder', s);
        expect(k).toMatch(/^[0-9a-f]{64}$/);
        if (/[^0-9a-f]/.test(s)) expect(k.includes(s)).toBe(false);
      }),
    );
  });

  it('P01.17: entries are served if and only if younger than 24 h, size stays at most 500, and the oldest goes first', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.oneof(
            fc.record({ op: fc.constant('set' as const), k: fc.integer({ min: 0, max: 700 }) }),
            fc.record({ op: fc.constant('get' as const), k: fc.integer({ min: 0, max: 700 }) }),
            fc.record({ op: fc.constant('tick' as const), ms: fc.integer({ min: 0, max: CACHE_TTL_MS / 3 }) }),
          ),
          { maxLength: 300 },
        ),
        (ops) => {
          let now = 0;
          const clock = { now: () => now, sleep: async () => {} };
          const cache = new MemoryCache(clock, 50);
          const model = new Map<string, number>();
          for (const o of ops) {
            if (o.op === 'tick') now += o.ms;
            else if (o.op === 'set') {
              const key = MemoryCache.key('nri', String(o.k));
              cache.set(key, o.k, now);
              model.delete(key);
              model.set(key, now);
              for (const [mk, t] of model) if (now - t >= CACHE_TTL_MS) model.delete(mk);
              while (model.size > 50) model.delete(model.keys().next().value!);
            } else {
              const key = MemoryCache.key('nri', String(o.k));
              const got = cache.get<number>(key);
              const at = model.get(key);
              const fresh = at !== undefined && now - at < CACHE_TTL_MS;
              expect(got !== undefined).toBe(fresh);
              if (!fresh) model.delete(key);
            }
            expect(cache.size()).toBeLessThanOrEqual(50);
          }
        },
      ),
    );
    expect(new MemoryCache({ now: () => 0, sleep: async () => {} }).capacity()).toBe(CACHE_MAX_ENTRIES);
  });

  it('P01.24: getOrStart joins a running call, restarts a dead one, and caches only answered results', async () => {
    const clock = new FakeClock(0);
    const cache = new MemoryCache(clock);
    let starts = 0;
    const answered: SourceResult<number> = { state: 'answered', data: 1, fetchedAt: 'x', link: 'https://example.org' };
    const start = async (): Promise<SourceResult<number>> => {
      starts++;
      await clock.sleep(3_000);
      return answered;
    };
    const a = cache.getOrStart('k', start, 10_000);
    const b = cache.getOrStart('k', start, 10_000);
    expect(starts).toBe(1);
    expect(a.settled).toBeUndefined();
    await clock.runAll();
    expect(await b.promise).toEqual(answered);
    expect(cache.getOrStart('k', start, 10_000).settled).toEqual(answered);
    expect(starts).toBe(1);

    const failing = async (): Promise<SourceResult<number>> => ({ state: 'failed', kind: 'error', message: 'm' });
    await cache.getOrStart('f', failing, 10_000).promise;
    expect(cache.get('f')).toBeUndefined();

    let deadStarts = 0;
    const never = (): Promise<SourceResult<number>> => {
      deadStarts++;
      return new Promise(() => {});
    };
    cache.getOrStart('d', never, 10_000);
    await clock.advance(5_000);
    cache.getOrStart('d', never, 10_000);
    expect(deadStarts).toBe(1);
    await clock.advance(5_000);
    cache.getOrStart('d', never, 10_000);
    expect(deadStarts).toBe(2);
  });
});
