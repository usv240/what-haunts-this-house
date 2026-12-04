// Spec 06 task 5.1: the progress callback, retrySource and the flood map retry (requirements 5 and 8).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { HttpClient } from '../src/deps.ts';
import { FLOOD_RETRY_BACKOFF_MS, FLOOD_RETRY_MIN_REMAINING_MS, LOOKUP_BUDGET_MS } from '../src/limits.ts';
import { FLOOD_TWICE, FLOOD_VIEWER_LABEL, FLOOD_VIEWER_LINK, MESSAGES, OTHERS_BELOW } from '../src/messages.ts';
import { createRecordsService, type ProgressEvent } from '../src/service.ts';
import type { RecordBundle } from '../src/types.ts';
import { CaptureLogger } from './capture-logger.ts';
import { FakeClock } from './fake-clock.ts';
import { FakeHttp, type Step } from './fake-http.ts';
import { exampleNySteps, matchers, perdidoSteps } from './scripts.ts';

const NOW = Date.UTC(2026, 11, 3, 12);
const PERDIDO = '1300 Perdido St, New Orleans, LA 70112';
const FINAL = new Set(['answered', 'failed', 'timed-out', 'skipped']);

type Outcome = 'ok' | '500' | 'err' | 'net';
const arbOutcome = fc.constantFrom<Outcome>('ok', '500', 'err', 'net');

function scripted(base: Step[], script: ReadonlyArray<readonly [number, Outcome]>): Step[] {
  return base.map((s, i) => {
    if (i === 0) return s;
    const [ms, o] = script[i % script.length]!;
    const out = o === 'ok' ? s.outcome : o === '500' ? { status: 500, json: {} } : o === 'err' ? { status: 200, json: { error: { code: 400 } } } : ('network-error' as const);
    return { ...s, latencyMs: ms, outcome: out };
  });
}

async function lookupWith(steps: Step[], address: string, onProgress?: (e: ProgressEvent) => void) {
  const clock = new FakeClock(NOW);
  const http = new FakeHttp(clock, steps);
  const svc = createRecordsService({ clock, http, logger: new CaptureLogger(), currentYear: 2026 });
  const p = svc.lookup(address, onProgress ? { onProgress } : {});
  await clock.runAll();
  const r = await p;
  if (r.state !== 'bundle') throw new Error('no bundle');
  return { bundle: r.bundle, http, clock, svc };
}

describe('progress', () => {
  it('P06.3: each source gets one asking event and then exactly one final event, and the bundle does not change (the view half is in packages/web/test/wakes-up.test.tsx)', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.boolean(),
        fc.array(fc.tuple(fc.integer({ min: 0, max: 12_000 }), arbOutcome), { minLength: 9, maxLength: 9 }),
        async (ny, script) => {
          const base = ny ? exampleNySteps() : perdidoSteps();
          const address = ny ? '16 Example Ave, Buffalo, NY 14202' : PERDIDO;
          const events: ProgressEvent[] = [];
          const withP = await lookupWith(scripted(base, script), address, (e) => events.push(e));
          const without = await lookupWith(scripted(base, script), address);
          expect(withP.bundle).toEqual(without.bundle);
          const sources = new Set(events.map((e) => e.source));
          for (const c of withP.bundle.checked) expect(sources.has(c.source)).toBe(true);
          for (const s of ['flood', 'nri', 'disasters', 'nylsl', 'water', 'nearby', 'radon', 'claims'] as const) {
            const mine = events.filter((e) => e.source === s);
            expect(mine.filter((e) => e.state === 'asking'), s).toHaveLength(1);
            expect(mine.filter((e) => FINAL.has(e.state)), s).toHaveLength(1);
            expect(mine[0]!.state, s).toBe('asking');
            expect(FINAL.has(mine[1]!.state), s).toBe(true);
          }
          for (const e of events) {
            if (e.state === 'failed' || e.state === 'timed-out') expect(e.message ?? '').not.toBe('');
          }
        },
      ),
      { numRuns: 30 },
    );
  });

  it('06:5.1 a final event carries the partial bundle, and its rows are those of the sources that have answered', async () => {
    const parts: RecordBundle[] = [];
    const finals: string[] = [];
    await lookupWith(perdidoSteps(), PERDIDO, (e) => {
      if (e.state !== 'asking') {
        finals.push(e.source);
        if (e.partial) parts.push(e.partial);
      }
    });
    expect(parts.length).toBe(finals.length);
    const first = parts[0]!;
    expect(first.checked.length).toBeLessThan(7);
    expect(parts.at(-1)!.checked.length).toBe(7);
  });

  it('06:5.1 a callback that throws does not stop the lookup', async () => {
    const { bundle } = await lookupWith(perdidoSteps(), PERDIDO, () => {
      throw new Error('page bug');
    });
    expect(bundle.checked).toHaveLength(7);
  });
});

describe('the flood map retry', () => {
  type FloodOutcome = 'ok' | '500' | '404' | 'err' | 'net' | 'slow';
  const arbFlood = fc.constantFrom<FloodOutcome>('ok', '500', '404', 'err', 'net', 'slow');
  const retryable = (o: FloodOutcome): boolean => o !== 'ok' && o !== '404';

  it('P06.5: at most two flood map calls, the 600 ms wait only with 2 s left, and the lookup ends inside the budget', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 4_900 }),
        fc.tuple(arbFlood, fc.integer({ min: 0, max: 4_800 })),
        fc.tuple(arbFlood, fc.integer({ min: 0, max: 4_800 })),
        async (geoMs, [o1, ms1], [o2, ms2]) => {
          const floodStep = (o: FloodOutcome, ms: number): Step => ({
            match: matchers.flood,
            times: 1,
            latencyMs: o === 'slow' ? 20_000 : ms,
            outcome:
              o === 'ok' || o === 'slow'
                ? { status: 200, fixture: 'nfhl/perdido.json' }
                : o === '500'
                  ? { status: 500, json: {} }
                  : o === '404'
                    ? { status: 404, json: {} }
                    : o === 'err'
                      ? { status: 200, json: { error: { code: 400, message: 'Failed to execute query.' } } }
                      : 'network-error',
          });
          const rest = perdidoSteps().filter((s) => s.match !== matchers.flood && s.match !== matchers.geocoder);
          const geo = { ...perdidoSteps()[0]!, latencyMs: geoMs };
          const clock = new FakeClock(NOW);
          const fake = new FakeHttp(clock, [geo, floodStep(o1, ms1), floodStep(o2, ms2), ...rest]);
          const floods: { start: number; end: number }[] = [];
          const http: HttpClient = {
            async get(url, init) {
              if (!matchers.flood(new URL(url))) return fake.get(url, init);
              const call = { start: clock.now(), end: -1 };
              floods.push(call);
              try {
                return await fake.get(url, init);
              } finally {
                call.end = clock.now();
              }
            },
          };
          const svc = createRecordsService({ clock, http, logger: new CaptureLogger(), currentYear: 2026 });
          let doneAt = -1;
          const p = svc.lookup(PERDIDO).then((r) => {
            doneAt = clock.now();
            return r;
          });
          await clock.runAll();
          const r = await p;
          if (r.state !== 'bundle') throw new Error('no bundle');
          const deadline = NOW + LOOKUP_BUDGET_MS;
          expect(doneAt).toBeLessThanOrEqual(deadline);
          expect(floods.length).toBeGreaterThanOrEqual(1);
          expect(floods.length).toBeLessThanOrEqual(2);
          for (const f of floods) expect(f.end).toBeLessThanOrEqual(deadline);
          const first = floods[0]!;
          const shouldRetry = retryable(o1) && deadline - first.end >= FLOOD_RETRY_MIN_REMAINING_MS;
          expect(floods.length).toBe(shouldRetry ? 2 : 1);
          if (floods.length === 2) expect(floods[1]!.start - first.end).toBe(FLOOD_RETRY_BACKOFF_MS);
          const row = r.bundle.checked.find((c) => c.source === 'flood')!;
          // An answer that lands exactly on the end of its window is a timeout (callWithBudget's timer is set first).
          const lands = (o: FloodOutcome, ms: number, f: { start: number }): boolean => o === 'ok' && f.start + ms < Math.min(f.start + 5_000, deadline);
          const lastOk = floods.length === 2 ? lands(o2, ms2, floods[1]!) : lands(o1, ms1, first);
          if (lastOk) expect(row.result).not.toBe('failed');
          else expect(row.result).toBe('failed');
          if (floods.length === 2 && row.result === 'failed') expect(row.line).toBe(`${FLOOD_TWICE} ${OTHERS_BELOW}`);
        },
      ),
      { numRuns: 120 },
    );
  });

  it('06:8.1 a network error is retried once after 600 ms and the second answer is used', async () => {
    const steps: Step[] = [
      perdidoSteps()[0]!,
      { match: matchers.flood, times: 1, latencyMs: 50, outcome: 'network-error' },
      ...perdidoSteps().slice(1),
    ];
    const { bundle, http } = await lookupWith(steps, PERDIDO);
    const calls = http.calls.filter((c) => matchers.flood(c.url));
    expect(calls).toHaveLength(2);
    expect(calls[1]!.startedAt - calls[0]!.startedAt).toBe(50 + FLOOD_RETRY_BACKOFF_MS);
    expect(bundle.checked.find((c) => c.source === 'flood')?.result).toBe('answered');
  });

  it('06:8.2 after two failed tries the message is "The FEMA flood map did not answer, twice. The other records are below."', async () => {
    const steps = perdidoSteps().map((s) => (s.match === matchers.flood ? { ...s, outcome: 'network-error' as const } : s));
    const { bundle } = await lookupWith(steps, PERDIDO);
    const row = bundle.checked.find((c) => c.source === 'flood')!;
    expect(row.result).toBe('failed');
    expect(row.line).toBe('The FEMA flood map did not answer, twice. The other records are below.');
    expect(bundle.messages).toContain(row.line);
    expect(FLOOD_VIEWER_LINK).toBe('https://msc.fema.gov/portal/search');
    expect(FLOOD_VIEWER_LABEL).toBe('FEMA Flood Map Service Center');
  });

  it('06:8.1 with less than 2 s left there is no retry, and the message stays the one-try message', async () => {
    const steps = perdidoSteps().map((s) =>
      s.match === matchers.geocoder ? { ...s, latencyMs: 4_000 } : s.match === matchers.flood ? { ...s, latencyMs: 3_500, outcome: 'network-error' as const } : s,
    );
    const { bundle, http } = await lookupWith(steps, PERDIDO);
    expect(http.calls.filter((c) => matchers.flood(c.url))).toHaveLength(1);
    expect(bundle.checked.find((c) => c.source === 'flood')?.line).toBe(`${MESSAGES.flood.error} ${OTHERS_BELOW}`);
  });
});

describe('retrySource', () => {
  it('06:5.2 retrySource asks one failed source again, reads the rest from the cache, and returns the merged bundle', async () => {
    const clock = new FakeClock(NOW);
    const steps: Step[] = [
      perdidoSteps()[0]!,
      { match: matchers.flood, times: 2, latencyMs: 50, outcome: 'network-error' },
      ...perdidoSteps().slice(1),
    ];
    const http = new FakeHttp(clock, steps);
    const svc = createRecordsService({ clock, http, logger: new CaptureLogger(), currentYear: 2026 });
    const p = svc.lookup(PERDIDO);
    await clock.runAll();
    const r = await p;
    if (r.state !== 'bundle') throw new Error('no bundle');
    expect(r.bundle.checked.find((c) => c.source === 'flood')?.result).toBe('failed');
    const before = http.calls.length;
    const events: ProgressEvent[] = [];
    const q = svc.retrySource('flood', r.bundle, { onProgress: (e) => events.push(e) });
    await clock.runAll();
    const merged = await q;
    const again = http.calls.slice(before);
    expect(again.length).toBe(1);
    expect(matchers.flood(again[0]!.url)).toBe(true);
    expect(merged.checked.find((c) => c.source === 'flood')?.result).toBe('answered');
    expect(merged.messages.some((m) => m.startsWith('The FEMA flood map'))).toBe(false);
    expect(merged.findings).toEqual(r.bundle.findings);
    const { bundle: full } = await lookupWith(perdidoSteps(), PERDIDO);
    expect(merged.quietRooms.map((x) => x.id)).toEqual(full.quietRooms.map((x) => x.id));
    const rows = (b: RecordBundle) => b.checked.filter((c) => c.source !== 'claims').map((c) => [c.source, c.result, c.line]);
    expect(rows(merged)).toEqual(rows(full));
    expect(merged.messages).toEqual(full.messages);
    expect(merged.claims).toEqual(r.bundle.claims);
    expect(events.map((e) => `${e.source} ${e.state}`)).toEqual(['flood asking', 'flood answered']);
  });

  it('06:5.2 a source that failed before and is not the one asked again stays failed, with its message', async () => {
    const clock = new FakeClock(NOW);
    const steps: Step[] = perdidoSteps().map((s) => (s.match === matchers.radon ? { ...s, times: 2, outcome: { status: 500, json: {} } } : s.match === matchers.flood ? { ...s, times: 2, outcome: 'network-error' as const } : s));
    steps.push({ match: matchers.flood, latencyMs: 50, outcome: { status: 200, fixture: 'nfhl/perdido.json' } });
    const http = new FakeHttp(clock, steps);
    const svc = createRecordsService({ clock, http, logger: new CaptureLogger(), currentYear: 2026 });
    const p = svc.lookup(PERDIDO);
    await clock.runAll();
    const r = await p;
    if (r.state !== 'bundle') throw new Error('no bundle');
    const radonBefore = r.bundle.checked.find((c) => c.source === 'radon')!;
    expect(radonBefore.result).toBe('failed');
    const q = svc.retrySource('flood', r.bundle);
    await clock.runAll();
    const merged = await q;
    expect(merged.checked.find((c) => c.source === 'radon')).toEqual(radonBefore);
    expect(http.calls.filter((c) => matchers.radon(c.url))).toHaveLength(2);
  });
});
