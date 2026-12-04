// Spec 04 task 4.2: the function URL handler (04:6.1, 04:6.2, H8).
import { createLimiters, NOT_POST, type ModelClient, type RecordsResponse, type RecordsService } from '@what-haunts/records';
import { describe, expect, it } from 'vitest';
import { CaptureLogger } from '../../records/test/capture-logger.ts';
import { FakeClock } from '../../records/test/fake-clock.ts';
import { NO_ROUTE, route, toPlainRequest, type UrlEvent } from '../src/handler.ts';

const TEST_ADDRESS = '1300 Perdido St, New Orleans, LA 70112';

function event(path: string, body: string | null, opts: { method?: string; ip?: string; base64?: boolean; headers?: Record<string, string> } = {}): UrlEvent {
  return {
    rawPath: path,
    headers: opts.headers ?? {},
    body: body === null ? null : opts.base64 ? Buffer.from(body).toString('base64') : body,
    isBase64Encoded: opts.base64 ?? false,
    requestContext: { http: { method: opts.method ?? 'POST', sourceIp: opts.ip ?? '203.0.113.7' } },
  };
}

function state(seen: string[] = []) {
  const logger = new CaptureLogger();
  const svc: RecordsService = {
    lookup: async (address) => {
      seen.push(address);
      return { state: 'refused', message: 'stub' } as RecordsResponse;
    },
    claims: async () => ({ state: 'failed', message: 'stub' }),
  };
  const model: ModelClient = { converse: async () => '{}' };
  const limits = createLimiters(new FakeClock(0), new Uint8Array(16), logger);
  return { svc, limits, model, logger };
}

describe('function URL handler', () => {
  it('04:6.1 routes /api/records, /api/claims and /api/words to their handlers', async () => {
    const seen: string[] = [];
    const s = state(seen);
    const r = await route(s, event('/api/records', JSON.stringify({ address: TEST_ADDRESS })));
    expect(r.statusCode).toBe(200);
    expect(seen).toEqual([TEST_ADDRESS]);
    const c = await route(s, event('/api/claims', JSON.stringify({ zip5: '70112' })));
    expect(c.statusCode).toBe(200);
    const w = await route(s, event('/api/words', JSON.stringify({ items: [] })));
    expect(w.statusCode).toBe(200);
    expect(JSON.parse(w.body)).toEqual({ items: [] });
    expect(r.headers['content-type']).toBe('application/json');
    expect(r.headers['cache-control']).toBe('no-store');
    expect(Object.keys(r.headers).some((k) => k.toLowerCase().startsWith('access-control') || k.toLowerCase() === 'set-cookie')).toBe(false);
  });

  it('04:6.1 any other path gets 404 with a plain message, and a GET gets 405', async () => {
    const s = state();
    const r = await route(s, event('/api/other', '{}'));
    expect(r.statusCode).toBe(404);
    expect(JSON.parse(r.body)).toEqual({ message: NO_ROUTE });
    const g = await route(s, event('/api/records', null, { method: 'GET' }));
    expect(g.statusCode).toBe(405);
    expect(JSON.parse(g.body)).toEqual({ message: NOT_POST });
  });

  it('04:6.1 decodes a base64 body', async () => {
    const seen: string[] = [];
    await route(state(seen), event('/api/records', JSON.stringify({ address: TEST_ADDRESS }), { base64: true }));
    expect(seen).toEqual([TEST_ADDRESS]);
  });

  it('04:6.2 the client IP is the source IP; a sent X-Forwarded-For is ignored', () => {
    const plain = toPlainRequest(event('/api/records', '{}', { ip: '203.0.113.7', headers: { 'x-forwarded-for': '198.51.100.1', cookie: 'a=b' } }));
    expect(plain.headers).toEqual({ 'x-forwarded-for': '203.0.113.7' });
    expect(plain.method).toBe('POST');
  });

  it('04:6.2 a client over the records limit is refused even when it changes its X-Forwarded-For', async () => {
    const s = state();
    const codes: number[] = [];
    for (let i = 0; i < 11; i++) {
      const r = await route(s, event('/api/records', JSON.stringify({ address: TEST_ADDRESS }), { headers: { 'x-forwarded-for': `198.51.100.${i}` } }));
      codes.push(r.statusCode);
    }
    expect(codes.slice(0, 10).every((c) => c === 200)).toBe(true);
    expect(codes[10]).toBe(429);
  });

  it('04:6.5 H8 the log holds no address, ZIP code or client IP', async () => {
    const s = state();
    for (let i = 0; i < 12; i++) await route(s, event('/api/records', JSON.stringify({ address: TEST_ADDRESS })));
    await route(s, event('/api/claims', JSON.stringify({ zip5: '70112' })));
    const text = s.logger.text();
    expect(text.length).toBeGreaterThan(0);
    for (const part of ['1300', 'Perdido', '70112', '203.0.113.7']) expect(text).not.toContain(part);
  });

  it('04:6.1 a handler that throws gives 500 with a plain message', async () => {
    const s = state();
    const broken = { ...s, limits: null as never };
    const r = await route(broken, event('/api/records', '{}'));
    expect(r.statusCode).toBe(500);
    expect(typeof JSON.parse(r.body).message).toBe('string');
  });
});
