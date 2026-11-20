import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NetworkError } from '../src/deps.ts';
import { FakeClock } from './fake-clock.ts';
import { FakeHttp, type Step } from './fake-http.ts';
import { loadFixture } from './fixtures.ts';

const START = Date.UTC(2026, 10, 19, 12, 0, 0);
const FLOOD = 'https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query?geometry=1,2&f=json';
const isFlood = (u: URL) => u.hostname === 'hazards.fema.gov';

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'fake-http-'));
  mkdirSync(join(root, 'nfhl'));
  writeFileSync(join(root, 'nfhl', 'case.json'), JSON.stringify({ features: [{ attributes: { FLD_ZONE: 'X' } }] }));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const make = (steps: Step[]) => {
  const clock = new FakeClock(START);
  return { clock, http: new FakeHttp(clock, steps, { fixtureRoot: root }) };
};
const signal = () => new AbortController().signal;

describe('loadFixture', () => {
  it('reads a JSON fixture by its path under the fixtures root', () => {
    expect(loadFixture('nfhl/case.json', root)).toEqual({ features: [{ attributes: { FLD_ZONE: 'X' } }] });
  });

  it('refuses paths that leave the fixtures root', () => {
    expect(() => loadFixture('../secret.json', root)).toThrow(/fixture path/);
    expect(() => loadFixture(join(root, 'nfhl', 'case.json'), root)).toThrow(/fixture path/);
  });
});

describe('FakeHttp', () => {
  it('returns the scripted fixture only after its latency on the fake clock', async () => {
    const { clock, http } = make([{ match: isFlood, latencyMs: 500, outcome: { status: 200, fixture: 'nfhl/case.json' } }]);
    let settled = false;
    const p = http.get(FLOOD, { signal: signal() }).then((r) => {
      settled = true;
      return r;
    });
    await clock.advance(499);
    expect(settled).toBe(false);
    await clock.advance(1);
    await expect(p).resolves.toEqual({ status: 200, json: { features: [{ attributes: { FLD_ZONE: 'X' } }] } });
    expect(http.calls).toEqual([{ url: new URL(FLOOD), startedAt: START, aborted: false }]);
  });

  it('returns a copy of inline JSON, so a caller cannot change the script', async () => {
    const json = { a: [1] };
    const { clock, http } = make([{ match: isFlood, latencyMs: 0, outcome: { status: 503, json } }]);
    const p = http.get(FLOOD, { signal: signal() });
    await clock.advance(0);
    const r = await p;
    expect(r.status).toBe(503);
    (r.json as { a: number[] }).a.push(2);
    expect(json.a).toEqual([1]);
  });

  it('rejects an unscripted URL, naming the host and path but never the query', async () => {
    const { http } = make([]);
    const p = http.get('https://example.org/x?address=1300%20Perdido', { signal: signal() });
    await expect(p).rejects.toThrow(/unscripted URL example\.org\/x/);
    await expect(p).rejects.not.toThrow(/Perdido/);
  });

  it('an abort before the latency rejects with an AbortError and is recorded', async () => {
    const { clock, http } = make([{ match: isFlood, latencyMs: 5_000, outcome: { status: 200, fixture: 'nfhl/case.json' } }]);
    const controller = new AbortController();
    const p = http.get(FLOOD, { signal: controller.signal });
    await clock.advance(1_000);
    controller.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
    expect(http.calls[0]?.aborted).toBe(true);
  });

  it('a network-error step throws NetworkError, whose message holds no URL', async () => {
    const { clock, http } = make([{ match: isFlood, latencyMs: 10, outcome: 'network-error' }]);
    const p = http.get(FLOOD, { signal: signal() });
    const caught = p.catch((e: unknown) => e);
    await clock.advance(10);
    const e = await caught;
    expect(e).toBeInstanceOf(NetworkError);
    expect(String((e as Error).message)).not.toMatch(/fema|geometry/);
  });

  it('a step with `times` is used that many times, then the next matching step is used', async () => {
    const { clock, http } = make([
      { match: isFlood, latencyMs: 0, outcome: 'network-error', times: 1 },
      { match: isFlood, latencyMs: 0, outcome: { status: 200, json: { ok: true } } },
    ]);
    const first = http.get(FLOOD, { signal: signal() }).catch((e: unknown) => e);
    await clock.advance(0);
    expect(await first).toBeInstanceOf(NetworkError);
    const second = http.get(FLOOD, { signal: signal() });
    await clock.advance(0);
    await expect(second).resolves.toEqual({ status: 200, json: { ok: true } });
    expect(http.calls).toHaveLength(2);
  });
});
