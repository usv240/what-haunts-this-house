// Spec 06 task 3.1: the field study's pure steps. The formatter writes counts and rates only (P06.1, 06:1.3).
// No test here calls the network: the throttle runs on a fake clock and the report is built from made-up lookups.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  addressLine,
  aggregate,
  AREAS,
  formatReport,
  HostThrottle,
  type LookupResult,
  nearestRank,
  parseArgs,
  pickEvenly,
  qualifies,
  RERUN_COMMAND,
  type SampledBuilding,
  type SourceKind,
  STUDY_SOURCES,
  type StudyMeta,
} from './field-study.ts';

const SOURCE_KINDS: readonly SourceKind[] = ['answered', 'no-record', 'failed', 'timed-out', 'skipped'];
const GEO_KINDS = ['matched', 'no-match', 'failed', 'timed-out'] as const;

const word = (min: number, max: number) => fc.stringMatching(new RegExp(`^[A-Z][a-z]{${min},${max}}$`));
const micro = (lo: number, hi: number) =>
  fc.integer({ min: lo * 1_000_000, max: hi * 1_000_000 }).filter((n) => n % 100 !== 0).map((n) => n / 1_000_000);

const buildingArb: fc.Arbitrary<SampledBuilding> = fc
  .record({
    area: fc.constantFrom(...AREAS.map((a) => a.name)),
    osmType: fc.constantFrom('node', 'way', 'relation'),
    osmId: fc.integer({ min: 10_000_000, max: 2_000_000_000 }),
    name: fc.tuple(word(7, 12), fc.constantFrom('Hall', 'Library', 'Courthouse')).map(([a, b]) => `${a} ${b}`),
    housenumber: fc.integer({ min: 1, max: 99_999 }).map(String),
    street: fc.tuple(word(6, 10), fc.constantFrom('St', 'Ave', 'Blvd')).map(([a, b]) => `${a} ${b}`),
    postcode: fc.integer({ min: 10_000, max: 99_999 }).map(String),
    host: word(8, 12).map((s) => s.toLowerCase()),
    lat: micro(24, 49),
    lon: micro(-125, -67),
  })
  .map((r) => ({
    area: r.area,
    osmType: r.osmType,
    osmId: r.osmId,
    lat: r.lat,
    lon: r.lon,
    tags: {
      amenity: 'library',
      name: r.name,
      'addr:housenumber': r.housenumber,
      'addr:street': r.street,
      'addr:postcode': r.postcode,
      'addr:city': r.area,
      website: `https://${r.host}.example.org/visit`,
    },
  }));

const resultArb = (b: SampledBuilding): fc.Arbitrary<LookupResult> =>
  fc
    .record({
      geocoder: fc.constantFrom(...GEO_KINDS),
      kinds: fc.array(fc.constantFrom(...SOURCE_KINDS), { minLength: STUDY_SOURCES.length, maxLength: STUDY_SOURCES.length }),
      houseMs: fc.integer({ min: 300, max: 9_500 }),
      rooms: fc.integer({ min: 0, max: 6 }),
    })
    .map((r) => {
      const matched = r.geocoder === 'matched';
      const sources = Object.fromEntries(STUDY_SOURCES.map((s, i) => [s, matched ? r.kinds[i]! : 'not-asked'])) as LookupResult['sources'];
      return { building: b, geocoder: r.geocoder, sources, houseMs: matched ? r.houseMs : null, rooms: matched ? r.rooms : null };
    });

const lookupsArb = fc.array(buildingArb, { minLength: 1, maxLength: 20 }).chain((bs) => fc.tuple(...bs.map(resultArb)));

const meta = (lookups: readonly LookupResult[]): StudyMeta => ({
  runDate: '2026-12-04',
  durationMs: 754_000,
  overpassInstances: ['https://overpass-api.de/api/interpreter'],
  candidates: Object.fromEntries(AREAS.map((a) => [a.name, 40])),
  sampled: Object.fromEntries(AREAS.map((a) => [a.name, lookups.filter((l) => l.building.area === a.name).length])),
});

function fixed(): LookupResult[] {
  const b = (area: string, i: number): SampledBuilding => ({
    area,
    osmType: 'node',
    osmId: 50_000_000 + i,
    tags: { amenity: 'townhall', name: `Sample Hall ${i}`, 'addr:housenumber': '16', 'addr:street': 'EXAMPLE AVE' },
  });
  const all = (k: SourceKind): LookupResult['sources'] => Object.fromEntries(STUDY_SOURCES.map((s) => [s, k])) as LookupResult['sources'];
  return [
    { building: b('Philadelphia', 1), geocoder: 'matched', sources: { ...all('answered'), nylsl: 'skipped', flood: 'timed-out' }, houseMs: 2_000, rooms: 6 },
    { building: b('Philadelphia', 2), geocoder: 'matched', sources: { ...all('answered'), nylsl: 'skipped', radon: 'failed' }, houseMs: 4_000, rooms: 5 },
    { building: b('New York State', 3), geocoder: 'matched', sources: { ...all('answered'), nearby: 'skipped', nylsl: 'no-record' }, houseMs: 6_000, rooms: 4 },
    { building: b('New York State', 4), geocoder: 'no-match', sources: all('not-asked'), houseMs: null, rooms: null },
  ];
}

describe('field study', () => {
  it('P06.1: the report holds no building name, house number with street, ZIP code, coordinates or URL from the input', () => {
    fc.assert(
      fc.property(lookupsArb, (lookups) => {
        const md = formatReport(aggregate(meta(lookups), lookups));
        for (const l of lookups) {
          const t = l.building.tags;
          const banned = [
            t.name!,
            `${t['addr:housenumber']} ${t['addr:street']}`,
            t['addr:street']!,
            t.website!,
            `https://www.openstreetmap.org/${l.building.osmType}/${l.building.osmId}`,
            String(l.building.osmId),
            String(l.building.lat),
            String(l.building.lon),
            l.building.lat!.toFixed(4),
            l.building.lon!.toFixed(4),
          ];
          for (const v of banned) expect(md).not.toContain(v);
          expect(md).not.toMatch(new RegExp(`(^|\\D)${t['addr:postcode']}(\\D|$)`));
        }
      }),
      { numRuns: 200 },
    );
  });

  it('06:1.5 the report gives the run date, the sample by area, each source, the times, the rooms and the no-match count', () => {
    const lookups = fixed();
    const md = formatReport(aggregate(meta(lookups), lookups));
    expect(md).toContain('2026-12-04');
    expect(md).toMatch(/\| Philadelphia \| 5 \| 40 \| 2 \|/);
    expect(md).toMatch(/\| New York State \| 15 \| 40 \| 2 \|/);
    expect(md).toMatch(/\| FEMA flood map \| 2 \| 0 \| 0 \| 1 \| 0 \| 1 \|/);
    expect(md).toMatch(/\| EPA radon zone map \| 2 \| 0 \| 1 \| 0 \| 0 \| 1 \|/);
    expect(md).toMatch(/\| New York lead service line inventory \| 0 \| 1 \| 0 \| 0 \| 2 \| 1 \|/);
    // Time to the house over the three drawn houses: 2.0, 4.0 and 6.0 s, nearest rank.
    expect(md).toContain('Median time to the house | 4.0 s');
    expect(md).toContain('90th percentile time to the house | 6.0 s');
    // Rooms with at least one record: 15 of 18.
    expect(md).toContain('15 of 18 (83 percent)');
    expect(md).toContain('Geocoder could not match the address | 1 of 4 (25 percent)');
    expect(md).toContain('Overpass API');
  });

  it('06:1.5 every rate has its "cannot tell" share beside it', () => {
    const lookups = fixed();
    const md = formatReport(aggregate(meta(lookups), lookups));
    const rateRows = md.split('\n').filter((l) => /^\| .* \| \d+ of \d+ \(\d+ percent\) \|/.test(l));
    expect(rateRows.length).toBeGreaterThanOrEqual(3);
    for (const row of rateRows) expect(row).toMatch(/\| \d+ of \d+ \(\d+ percent\) \|$/);
    expect(md).toContain('Cannot tell');
  });

  it('06:1.6 (spec 07 revision) the report states its scope as a held-out evaluation and the exact rerun command', () => {
    const lookups = fixed();
    const md = formatReport(aggregate(meta(lookups), lookups));
    expect(md).toContain('## Scope and what each measure teaches');
    expect(md).toMatch(/held-out evaluation/);
    expect(md).toMatch(/in place of homes/);
    expect(md).toMatch(/one run, on one day/i);
    expect(md).toMatch(/throttle/i);
    expect(RERUN_COMMAND).toBe('node scripts/field-study.ts');
    expect(md).toContain('`node scripts/field-study.ts`');
  });

  it('06:1.5 the report text follows copy.md: no dashes, no exclamation marks, no H4 words', () => {
    fc.assert(
      fc.property(lookupsArb, (lookups) => {
        const md = formatReport(aggregate(meta(lookups), lookups));
        expect(md).not.toMatch(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D!]/);
        expect(md).not.toMatch(/\b(safe|safely|safety|risk-free|no risk)\b/i);
      }),
      { numRuns: 50 },
    );
  });

  it('06:1.1 only public buildings with a house number, a street and a city or postcode qualify', () => {
    const base = { amenity: 'library', 'addr:housenumber': '16', 'addr:street': 'EXAMPLE AVE', 'addr:city': 'Denver' };
    expect(qualifies(base)).toBe(true);
    expect(qualifies({ ...base, amenity: 'townhall' })).toBe(true);
    expect(qualifies({ ...base, amenity: 'courthouse' })).toBe(true);
    expect(qualifies({ ...base, amenity: 'school' })).toBe(false);
    expect(qualifies({ ...base, building: 'house' })).toBe(false);
    expect(qualifies({ amenity: 'library', 'addr:street': 'EXAMPLE AVE', 'addr:city': 'Denver' })).toBe(false);
    expect(qualifies({ amenity: 'library', 'addr:housenumber': '16', 'addr:city': 'Denver' })).toBe(false);
    expect(qualifies({ amenity: 'library', 'addr:housenumber': '16', 'addr:street': 'EXAMPLE AVE' })).toBe(false);
    expect(qualifies({ amenity: 'library', 'addr:housenumber': '16', 'addr:street': 'EXAMPLE AVE', 'addr:postcode': '70112' })).toBe(true);
  });

  it('06:1.1 the sample is evenly spaced over the candidates sorted by element id', () => {
    const els = [9, 3, 7, 1, 5, 2, 8, 4, 6, 10].map((id) => ({ type: 'node', id }));
    expect(pickEvenly(els, 5).map((e) => e.id)).toEqual([1, 3, 5, 7, 9]);
    expect(pickEvenly(els, 20).map((e) => e.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(pickEvenly(els, 0)).toEqual([]);
    expect(AREAS.reduce((n, a) => n + a.target, 0)).toBe(50);
  });

  it('06:1.1 the one-line address comes from the address tags', () => {
    expect(addressLine({ 'addr:housenumber': '16', 'addr:street': 'EXAMPLE AVE', 'addr:city': 'Denver', 'addr:postcode': '80202' }, 'CO')).toBe(
      '16 EXAMPLE AVE, Denver, CO 80202',
    );
    expect(addressLine({ 'addr:housenumber': '16;18', 'addr:street': 'EXAMPLE AVE', 'addr:postcode': '70112', 'addr:state': 'LA' }, 'NY')).toBe(
      '16 EXAMPLE AVE, LA 70112',
    );
  });

  it('06:1.4 the throttle spaces calls to one host by at least one second and leaves other hosts alone', async () => {
    const sleeps: number[] = [];
    const clock = {
      now: () => 0,
      sleep: (ms: number) => {
        sleeps.push(ms);
        return Promise.resolve();
      },
    };
    const throttle = new HostThrottle(clock, 1_000);
    const slots = await Promise.all(
      ['https://a.example.org/1', 'https://a.example.org/2', 'https://b.example.org/1', 'https://a.example.org/3'].map((u) => throttle.wait(u)),
    );
    expect(slots).toEqual([0, 1_000, 0, 2_000]);
    expect(sleeps).toEqual([0, 1_000, 0, 2_000]);
  });

  it('06:1.2 the raw folder is kept only with --keep', () => {
    expect(parseArgs([])).toEqual({ keep: false });
    expect(parseArgs(['--keep'])).toEqual({ keep: true });
    expect(() => parseArgs(['--other'])).toThrow();
  });

  it('06:1.5 nearest rank gives the median and the 90th percentile', () => {
    expect(nearestRank([5, 1, 3], 0.5)).toBe(3);
    expect(nearestRank([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.9)).toBe(9);
    expect(nearestRank([], 0.5)).toBeNull();
  });
});
