// Spec 06 task 2.2: lead service line counts within 250 meters (requirement 2, design section 2, H10).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { BANNED_WORDS, BUILDING_PHRASES } from '../src/honesty.ts';
import { buildLetter, letterText } from '../src/letter.ts';
import { createRecordsService } from '../src/service.ts';
import {
  buildNearby,
  COVERED_POPULATION,
  COVERED_SYSTEMS,
  NEARBY_FEW_LINE,
  nearbyLetterLine,
  nearbyLines,
  nearbyUrl,
  parseNearby,
} from '../src/sources/lsl-nearby.ts';
import type { NearbySide } from '../src/types.ts';
import { CaptureLogger } from './capture-logger.ts';
import { FakeClock } from './fake-clock.ts';
import { FakeHttp, type Step } from './fake-http.ts';
import { loadFixture } from './fixtures.ts';
import { matchers, perdidoSteps } from './scripts.ts';

const NOW = Date.UTC(2026, 11, 3, 12);
const ADDRESS = '1300 Perdido St, New Orleans, LA 70112';
const WITHIN = 'within 250 meters of this address';

/** A water system reply naming one covered system. Synthetic: an attribute row with no address or point. */
function waterReply(pwsid: string, name: string): unknown {
  return {
    features: [
      {
        attributes: {
          PWSID: pwsid,
          PWS_Name: name,
          Symbology_Field: 'System Sourced',
          Data_Provider_Type: null,
          Population_Served_Count: 1000,
          Detailed_Facility_Report: null,
        },
      },
    ],
  };
}

const sys = (pwsid: string) => COVERED_SYSTEMS.find((s) => s.pwsid === pwsid)!;
const layerOf = (pwsid: string) => (u: URL) => `https://${u.hostname}${u.pathname}` === `${sys(pwsid).layer}/query`;
const groupIs = (field: string) => (u: URL) => u.searchParams.get('groupByFieldsForStatistics') === field;

/** The Perdido script with the water reply naming a covered system, and the nearby steps after it. */
function coveredSteps(pwsid: string, nearby: Step[], waterLatency = 50): Step[] {
  const s = sys(pwsid);
  return [
    ...perdidoSteps().map((st) => (st.match === matchers.water ? { ...st, latencyMs: waterLatency, outcome: { status: 200, json: waterReply(s.pwsid, s.name) } } : st)),
    ...nearby,
  ];
}

async function lookup(steps: Step[]) {
  const clock = new FakeClock(NOW);
  const http = new FakeHttp(clock, steps);
  const logger = new CaptureLogger();
  const svc = createRecordsService({ clock, http, logger, currentYear: 2026 });
  let doneAt = -1;
  const p = svc.lookup(ADDRESS).then((r) => {
    doneAt = clock.now();
    return r;
  });
  await clock.runAll();
  const r = await p;
  if (r.state !== 'bundle') throw new Error('no bundle');
  return { b: r.bundle, http, logger, doneAt };
}

const phillySteps = (latencyMs = 50): Step[] => [
  { match: (u) => layerOf('PA1510001')(u) && groupIs('SLClass')(u), latencyMs, outcome: { status: 200, fixture: 'lsl-nearby/philadelphia-slclass.json' } },
];

describe('nearby counts: the records service', () => {
  it('06:2.1 reads the counts from the covered system the water system names, after the water system answers', async () => {
    const { b, http } = await lookup(coveredSteps('PA1510001', phillySteps(), 400));
    expect(b.nearby.kind).toBe('answered');
    if (b.nearby.kind !== 'answered') return;
    expect(b.nearby.system.pwsid).toBe('PA1510001');
    expect(b.nearby.total).toBe(2644);
    expect(b.nearby.sides).toHaveLength(1);
    expect(b.nearby.sides[0]!.classes).toEqual([
      { label: 'Galvanized', count: 8 },
      { label: 'Lead', count: 40 },
      { label: 'Non-Lead', count: 1981 },
      { label: 'Unknown', count: 615 },
    ]);
    const water = http.calls.find((c) => matchers.water(c.url))!;
    const nearby = http.calls.filter((c) => layerOf('PA1510001')(c.url));
    expect(nearby).toHaveLength(1);
    expect(nearby[0]!.startedAt).toBeGreaterThanOrEqual(water.startedAt + 400);
    const row = b.checked.find((c) => c.source === 'nearby');
    expect(row?.result).toBe('answered');
    expect(row?.line).toContain(WITHIN);
  });

  it('06:2.1 an address whose water system is not covered reads no layer and is not-covered', async () => {
    const { b, http } = await lookup(perdidoSteps());
    expect(b.nearby).toEqual({ kind: 'not-covered' });
    expect(http.calls.every((c) => !COVERED_SYSTEMS.some((s) => layerOf(s.pwsid)(c.url)))).toBe(true);
    expect(b.checked.map((c) => c.source)).toEqual(['flood', 'nri', 'disasters', 'nylsl', 'water', 'radon', 'claims']);
  });

  it('06:2.2 the query asks for counts only, grouped by the class field, at 250 meters, for every covered field', () => {
    for (const s of COVERED_SYSTEMS) {
      for (const f of s.fields) {
        const u = new URL(nearbyUrl(s, f.field, -90.0, 25.0));
        expect(`https://${u.hostname}${u.pathname}`).toBe(`${s.layer}/query`);
        expect(u.searchParams.has('outFields')).toBe(false);
        expect(u.searchParams.get('where')).toBe('1=1');
        expect(u.searchParams.get('returnGeometry')).toBe('false');
        expect(u.searchParams.get('distance')).toBe('250');
        expect(u.searchParams.get('units')).toBe('esriSRUnit_Meter');
        expect(u.searchParams.get('geometryType')).toBe('esriGeometryPoint');
        expect(u.searchParams.get('inSR')).toBe('4326');
        expect(u.searchParams.get('spatialRel')).toBe('esriSpatialRelIntersects');
        expect(u.searchParams.get('groupByFieldsForStatistics')).toBe(f.field);
        expect(u.searchParams.get('f')).toBe('json');
        expect(JSON.parse(u.searchParams.get('outStatistics')!)).toEqual([{ statisticType: 'count', onStatisticField: s.oidField, outStatisticFieldName: 'n' }]);
      }
    }
    expect(COVERED_SYSTEMS.map((s) => s.pwsid)).toEqual(['PA1510001', 'TX0150018', 'TX0570004', 'CO0116001', 'MI0001800', 'DC0000002', 'PA5020038']);
  });

  it('06:2.3 a two-sided system gives a system side and a customer side, each as recorded', async () => {
    const steps = coveredSteps('PA5020038', [
      { match: (u) => layerOf('PA5020038')(u) && groupIs('FinalReportedMaterialPublic')(u), latencyMs: 50, outcome: { status: 200, fixture: 'lsl-nearby/pittsburgh-public.json' } },
      { match: (u) => layerOf('PA5020038')(u) && groupIs('FinalReportedMaterialPrivate')(u), latencyMs: 50, outcome: { status: 200, fixture: 'lsl-nearby/pittsburgh-private.json' } },
    ]);
    const { b } = await lookup(steps);
    if (b.nearby.kind !== 'answered') throw new Error(b.nearby.kind);
    expect(b.nearby.sides.map((s) => [s.side, s.total])).toEqual([
      ['System side', 873],
      ['Customer side', 873],
    ]);
    expect(b.nearby.sides[0]!.classes[0]).toEqual({ label: 'Abandoned_Lead', count: 1 });
    expect(b.nearby.total).toBe(873);
  });

  it('06:2.3 a blank class shows as "no class recorded", and format characters are removed from labels', () => {
    const json = { features: [{ attributes: { SLClass: null, n: 3 } }, { attributes: { SLClass: '', n: 2 } }, { attributes: { SLClass: 'Le\u200Bad\uFEFF', n: 5 } }] };
    expect(parseNearby(json, 'SLClass')).toEqual([
      { label: 'no class recorded', count: 5 },
      { label: 'Lead', count: 5 },
    ]);
    expect(() => parseNearby(loadFixture('lsl-nearby/error-body.json'), 'SLClass')).toThrow();
  });

  it('06:2.4 a total under 10 is few, with the plain sentence and no class counts', async () => {
    const steps = coveredSteps('DC0000002', [
      { match: (u) => layerOf('DC0000002')(u) && groupIs('Display_Category')(u), latencyMs: 50, outcome: { status: 200, fixture: 'lsl-nearby/dc-few.json' } },
    ]);
    const { b } = await lookup(steps);
    expect(b.nearby.kind).toBe('few');
    expect('sides' in b.nearby).toBe(false);
    const text = nearbyLines(b.nearby).join(' ');
    expect(text).toContain(NEARBY_FEW_LINE);
    expect(NEARBY_FEW_LINE).toBe('Fewer than 10 service lines are listed within 250 meters of this address.');
    expect(text).not.toContain('Verified Non-Lead');
    expect(b.checked.find((c) => c.source === 'nearby')?.line).toBe(NEARBY_FEW_LINE);
  });

  it('06:2.6 a nearby count is never a ghost, and it is a letter fact worded for the area', async () => {
    const plain = await lookup(perdidoSteps());
    const { b } = await lookup(coveredSteps('PA1510001', phillySteps()));
    expect(b.findings.map((f) => f.id)).toEqual(plain.b.findings.map((f) => f.id));
    expect(b.findings.some((f) => f.kind === 'service-line')).toBe(false);
    expect(b.quietHouseLine).toBe(plain.b.quietHouseLine);
    const letter = letterText(buildLetter(b, b.claims));
    expect(letter).toContain(`2,644 service lines ${WITHIN}`);
    expect(letter).toContain('"Lead": 40');
    expect(letter).not.toMatch(/this street/i);
    expect(letterText(buildLetter(plain.b, plain.b.claims))).not.toContain(WITHIN);
  });

  it('06:2.7 an error body or a slow layer gives a named, plain message, and the other records still show', async () => {
    const err = await lookup(coveredSteps('PA1510001', [{ match: layerOf('PA1510001'), latencyMs: 50, outcome: { status: 200, fixture: 'lsl-nearby/error-body.json' } }]));
    expect(err.b.nearby.kind).toBe('failed');
    const errMsg = 'The Philadelphia Water Department service line map sent an error. The other records are below.';
    expect(err.b.messages).toContain(errMsg);
    expect(err.b.checked.find((c) => c.source === 'nearby')).toMatchObject({ result: 'failed', line: errMsg });
    expect(err.b.findings).toHaveLength(5);

    const slow = await lookup(coveredSteps('PA1510001', phillySteps(20_000)));
    expect(slow.b.nearby.kind).toBe('timed-out');
    expect(slow.b.messages).toContain('The Philadelphia Water Department service line map did not answer in time. The other records are below.');
    expect(slow.doneAt - NOW).toBeLessThanOrEqual(9_000);
    expect(slow.b.findings).toHaveLength(5);
    expect(slow.b.letterFacts.map((f) => f.kind)).toEqual(['disaster-history', 'water-system']);
  });

  it('06:2.7 the log holds only the source, the kind, the status and the duration for the layer', async () => {
    const { logger } = await lookup(coveredSteps('PA1510001', phillySteps()));
    const ev = logger.events.filter((e) => e.source === 'nearby');
    expect(ev).toHaveLength(1);
    expect(Object.keys(ev[0]!).sort()).toEqual(['durationMs', 'kind', 'source', 'status']);
    expect(logger.text()).not.toContain('PA1510001');
  });

  it('06:2.8 the seven covered systems serve 8,028,492 people by EPA counts', () => {
    expect(COVERED_SYSTEMS.reduce((n, s) => n + s.populationServed, 0)).toBe(8_028_492);
    expect(COVERED_POPULATION).toBe(8_028_492);
  });
});

const arbClass = fc.record({ label: fc.string({ maxLength: 40 }), count: fc.nat({ max: 3000 }) });

describe('nearby counts: the text', () => {
  it('P06.2: for any nearby counts, the text says within 250 meters of this address, no H1 phrase, not this street; under 10 shows the few line and no class count', () => {
    const arbSystem = fc.constantFrom(...COVERED_SYSTEMS);
    fc.assert(
      fc.property(
        arbSystem.chain((s) =>
          fc.tuple(
            fc.constant(s),
            fc.tuple(...s.fields.map((f) => fc.array(arbClass, { maxLength: 6 }).map((classes): NearbySide => ({ side: f.side, field: f.field, classes, total: classes.reduce((n, c) => n + c.count, 0) })))),
          ),
        ),
        ([s, sides]) => {
          const r = buildNearby(s, sides, '2026-12-03T00:00:00.000Z');
          const placeholder = (): string => '"LABEL"';
          const lines = nearbyLines(r, placeholder);
          const letter = nearbyLetterLine(r, placeholder);
          expect(letter).not.toBeNull();
          const text = [...lines, letter!].join(' ');
          expect(text).toContain(WITHIN);
          expect(text).not.toMatch(BUILDING_PHRASES);
          expect(text).not.toMatch(/this street/i);
          expect(text).not.toMatch(BANNED_WORDS);
          expect(text).not.toMatch(/[!\u2010-\u2015]/);
          const total = Math.max(0, ...sides.map((x) => x.total));
          if (total < 10) {
            expect(r.kind).toBe('few');
            expect(lines).toContain(NEARBY_FEW_LINE);
            expect(letter).toBe(NEARBY_FEW_LINE);
            expect(text).not.toContain('"LABEL"');
          } else {
            expect(r.kind).toBe('answered');
          }
        },
      ),
      { numRuns: 300 },
    );
  });
});

