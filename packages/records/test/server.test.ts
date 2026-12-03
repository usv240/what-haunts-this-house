// Task 13: limiter, route handlers and the App helper.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { claimsBody, loadClaimsForLetter } from '../src/app/claims-client.ts';
import { fetchHttpClient, USER_AGENT } from '../src/http.ts';
import { createLimiters, handleClaimsRoute, handleRecordsRoute } from '../src/handlers.ts';
import { RECORDS_PER_CLIENT, RECORDS_PER_INSTANCE, WINDOW_SECONDS } from '../src/limits.ts';
import { clientIp, clientKey, FixedWindowLimiter } from '../src/limiter.ts';
import { ADDRESS_HELP, MESSAGES, NOT_POST } from '../src/messages.ts';
import type { RecordsService } from '../src/service.ts';
import type { ClaimsFacts } from '../src/types.ts';
import { CaptureLogger } from './capture-logger.ts';
import { FakeClock } from './fake-clock.ts';

const salt = new Uint8Array(16).fill(7);

function fakeService() {
  const calls: string[] = [];
  const svc: RecordsService = {
    async lookup(a) {
      calls.push(a);
      return { state: 'refused', message: 'x' };
    },
    async claims(z) {
      calls.push(z);
      return { state: 'pending' };
    },
  };
  return { svc, calls };
}

const post = (body: unknown, ip = '203.0.113.9') => ({
  method: 'POST',
  headers: { 'x-forwarded-for': `198.51.100.1, ${ip}` },
  bodyText: typeof body === 'string' ? body : JSON.stringify(body),
});

describe('limiter', () => {
  it('P01.25: fixed windows, refused requests count, retry time rounded up, no expired key kept', () => {
    fc.assert(
      fc.property(fc.array(fc.tuple(fc.integer({ min: 0, max: 30_000 }), fc.constantFrom('a', 'b', 'c')), { maxLength: 80 }), (reqs) => {
        let now = 0;
        const lim = new FixedWindowLimiter({ now: () => now, sleep: async () => {} }, 3, 60_000);
        const model = new Map<string, { start: number; count: number }>();
        for (const [gap, key] of reqs) {
          now += gap;
          for (const [k, w] of model) if (now >= w.start + 60_000) model.delete(k);
          const w = model.get(key) ?? { start: now, count: 0 };
          w.count++;
          model.set(key, w);
          const r = lim.hit(key);
          expect(r.allowed).toBe(w.count <= 3);
          if (!r.allowed) expect(r.retryAfterSeconds).toBe(Math.max(1, Math.ceil((w.start + 60_000 - now) / 1000)));
          expect(lim.size()).toBe(model.size);
        }
      }),
    );
  });
  it('01:17.6 the client IP is the last X-Forwarded-For entry', () => {
    expect(clientIp({ 'X-Forwarded-For': '192.0.2.1, 192.0.2.2 ' })).toBe('192.0.2.2');
    expect(clientIp({})).toBe('no-forwarded-for');
    expect(clientIp({ 'x-forwarded-for': '192.0.2.1,' })).toBe('no-forwarded-for');
    expect(clientKey('192.0.2.2', salt)).toMatch(/^[0-9a-f]{64}$/);
    expect(clientKey('192.0.2.2', salt)).not.toBe(clientKey('192.0.2.2', new Uint8Array(16)));
  });
});

describe('records route', () => {
  it('01:13.1 a GET gives 405', async () => {
    const { svc } = fakeService();
    const r = await handleRecordsRoute(svc, createLimiters(new FakeClock(0), salt, new CaptureLogger()), { method: 'GET', headers: {}, bodyText: '' });
    expect(r).toEqual({ status: 405, json: { message: NOT_POST } });
  });
  it('01:1.3 bad bodies give 400 and call no source', async () => {
    const { svc, calls } = fakeService();
    const limits = createLimiters(new FakeClock(0), salt, new CaptureLogger());
    for (const b of ['x', '[]', { address: 1 }, { address: 'a', extra: 1 }, { address: 'x'.repeat(3000) }]) {
      expect((await handleRecordsRoute(svc, limits, post(b))).status).toBe(400);
    }
    expect(calls).toHaveLength(0);
    expect((await handleRecordsRoute(svc, limits, post({ address: '1300 Perdido St' }))).status).toBe(200);
  });
  it('01:17.3 the eleventh request from one client is refused with the time left', async () => {
    const { svc, calls } = fakeService();
    const logger = new CaptureLogger();
    const limits = createLimiters(new FakeClock(0), salt, logger);
    for (let i = 0; i < RECORDS_PER_CLIENT; i++) expect((await handleRecordsRoute(svc, limits, post({ address: 'a' }))).status).toBe(200);
    const r = await handleRecordsRoute(svc, limits, post({ address: 'a' }));
    expect(r).toEqual({ status: 429, json: { message: `Too many lookups from this connection. Please try again in ${WINDOW_SECONDS} seconds.` } });
    expect(calls).toHaveLength(RECORDS_PER_CLIENT);
    expect(logger.text()).not.toContain('203.0.113.9');
  });
  it('01:17.4 the 121st request on one instance is refused', async () => {
    const { svc } = fakeService();
    const limits = createLimiters(new FakeClock(0), salt, new CaptureLogger());
    for (let i = 0; i < RECORDS_PER_INSTANCE; i++) await handleRecordsRoute(svc, limits, post({ address: 'a' }, `10.0.${Math.floor(i / 5)}.${i % 5}`));
    const r = await handleRecordsRoute(svc, limits, post({ address: 'a' }, '10.9.9.9'));
    expect(r.status).toBe(429);
    expect((r.json as { message: string }).message).toContain('too many lookups in the last minute');
  });
  it('01:13.8 a thrown error gives 500 with no stack text', async () => {
    const svc: RecordsService = {
      lookup: async () => {
        throw new Error('secret https://x');
      },
      claims: async () => ({ state: 'pending' }),
    };
    const r = await handleRecordsRoute(svc, createLimiters(new FakeClock(0), salt, new CaptureLogger()), post({ address: 'a' }));
    expect(r.status).toBe(500);
    expect(JSON.stringify(r.json)).not.toContain('secret');
  });
});

describe('claims route', () => {
  it('01:10.11 a ZIP+4 body gives 400 and calls no source', async () => {
    const { svc, calls } = fakeService();
    const limits = createLimiters(new FakeClock(0), salt, new CaptureLogger());
    expect((await handleClaimsRoute(svc, limits, post({ zip5: '70112-1234' }))).status).toBe(400);
    expect(calls).toHaveLength(0);
    expect((await handleClaimsRoute(svc, limits, post({ zip5: '70112' }))).json).toEqual({ state: 'pending' });
  });
});

describe('App helper', () => {
  it('01:10.12 an answer at 12.5 s gives the timeout message and does not change it later', async () => {
    const clock = new FakeClock(0);
    const answer: ClaimsFacts = { state: 'answered', fact: null, noDataLine: 'n' };
    const p = loadClaimsForLetter(
      (_z, signal) => clock.sleep(12_500, signal).then(() => answer),
      clock,
      '70112',
    );
    await clock.runAll();
    expect(await p).toEqual({ state: 'failed', message: MESSAGES.claims.timeout });
    expect(claimsBody('70112')).toBe('{"zip5":"70112"}');
  });
  it('P01.24: an answer by 12 s is used', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: 20_000 }), async (ms) => {
        const clock = new FakeClock(0);
        const answer: ClaimsFacts = { state: 'answered', fact: null, noDataLine: 'n' };
        const p = loadClaimsForLetter((_z, signal) => clock.sleep(ms, signal).then(() => answer), clock, '70112');
        await clock.runAll();
        expect(await p).toEqual(ms < 12_000 ? answer : { state: 'failed', message: MESSAGES.claims.timeout });
      }),
      { numRuns: 50 },
    );
  });
});

describe('fetchHttpClient', () => {
  it('01:11.7 sends the User-Agent on the server; the browser form sends none and no credentials', async () => {
    const seen: RequestInit[] = [];
    const fetchImpl = (async (_u: string, init: RequestInit) => {
      seen.push(init);
      return new Response('{"a":1}', { status: 200 });
    }) as unknown as typeof fetch;
    await fetchHttpClient({ userAgent: USER_AGENT, fetchImpl }).get('https://example.org', { signal: new AbortController().signal });
    await fetchHttpClient({ userAgent: null, fetchImpl }).get('https://example.org', { signal: new AbortController().signal });
    expect((seen[0]!.headers as Record<string, string>)['User-Agent']).toBe(USER_AGENT);
    expect((seen[1]!.headers as Record<string, string>)['User-Agent']).toBeUndefined();
    expect(seen[1]!.credentials).toBe('omit');
  });
  it('01:1.2 the help message is the example address line', () => {
    expect(ADDRESS_HELP).toContain('1300 Perdido St');
  });
});
