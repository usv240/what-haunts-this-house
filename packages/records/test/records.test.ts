// Tasks 5.1, 8, 9, 10, 11 and 12: messages, source clients, classification, templates, bundle and lookup.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  classifyClaims,
  classifyDisasters,
  classifyFlood,
  classifyHazards,
  classifyRadon,
  classifyServiceLine,
  classifyWater,
  type Ctx,
  FLOOD_INSURANCE_LINE,
  RADON_ADVICE,
} from '../src/classify.ts';
import { NetworkError } from '../src/deps.ts';
import { BANNED_WORDS, BUILDING_PHRASES, FALLBACK_LINE, numbersAndDates, recordTokens } from '../src/honesty.ts';
import { ADDRESS_HELP, MESSAGES, messageFor, NYLSL_OUTSIDE_NY, OTHERS_BELOW } from '../src/messages.ts';
import { readLiteral } from '../src/soql.ts';
import { FLOOD_FIELDS, floodUrl, nriUrl, parseFlood, parseNri, parseRadon, parseWater } from '../src/sources/arcgis.ts';
import { buildUrl as geocoderUrl, parse as parseGeocoder } from '../src/sources/geocoder.ts';
import { SEVERITY } from '../src/normalize/category.ts';
import { type MatchedRow, nylslUrl, nylslWhere, parseNylsl, parseNylslMetadata, streetCore } from '../src/sources/nylsl.ts';
import { claimsUrl, parseClaimsPage, parseDisasterPage, type Declaration } from '../src/sources/openfema.ts';
import { createRecordsService } from '../src/service.ts';
import type { Finding, QuietRoom, RecordBundle } from '../src/types.ts';
import { arbAnyText, arbHousePart, TABLE_SPELLINGS } from './arbitraries.ts';
import { CaptureLogger } from './capture-logger.ts';
import { FakeClock } from './fake-clock.ts';
import { FakeHttp, type Step } from './fake-http.ts';
import { loadFixture } from './fixtures.ts';
import { exampleNySteps, matchers, perdidoSteps } from './scripts.ts';

const ctx = (logger = new CaptureLogger()): Ctx => ({ logger, fetchedAt: '2026-12-03T00:00:00.000Z', link: 'https://example.org/record' });
const NOW = Date.UTC(2026, 11, 3, 12);

async function runLookup(steps: Step[], address: string, logger = new CaptureLogger()) {
  const clock = new FakeClock(NOW);
  const http = new FakeHttp(clock, steps);
  const svc = createRecordsService({ clock, http, logger, currentYear: 2026 });
  const p = svc.lookup(address);
  await clock.runAll();
  return { res: await p, http, clock, svc, logger };
}

const lines = (b: RecordBundle): string[] => [
  ...b.findings.map((f) => f.line),
  ...b.quietRooms.map((q) => q.line),
  ...b.letterFacts.map((f) => f.line),
  ...b.checked.map((c) => c.line),
  ...b.messages,
];

describe('messages', () => {
  it('01:13.1 messages are verbatim and pass the copy checks', () => {
    expect(MESSAGES.flood.timeout).toBe('The FEMA flood map did not answer in time.');
    expect(ADDRESS_HELP).toBe('Please type a US street address, for example 1300 Perdido St, New Orleans, LA 70112.');
    for (const byKind of Object.values(MESSAGES)) {
      for (const m of Object.values(byKind)) {
        expect(m).not.toMatch(BANNED_WORDS);
        expect(m).not.toMatch(/[!\u2013\u2014]/);
      }
    }
  });
  it('01:13.5 adds the others line only when another source answered; 01:13.6 uses the scope word', () => {
    expect(messageFor('disasters', 'timeout', 'this parish', true)).toBe(`${MESSAGES.disasters.timeout} ${OTHERS_BELOW}`);
    expect(messageFor('disasters', 'no data', 'this parish')).toBe('FEMA lists no federal disaster declarations for this parish.');
    expect(messageFor('flood', 'error', 'this county', false)).toBe(MESSAGES.flood.error);
  });
});

describe('source clients', () => {
  it('01:2.2 the geocoder fixture gives the place, county name and scope word', () => {
    const p = parseGeocoder(loadFixture('geocoder/perdido.json'));
    expect(p.kind).toBe('match');
    if (p.kind !== 'match') return;
    expect(p.place.tract).toBe('22071013400');
    expect(p.place.countyFips).toBe('22071');
    expect(p.place.countyName).toBe('Orleans Parish');
    expect(p.place.scopeWord).toBe('this parish');
    expect(p.place.zip5).toBe('70112');
    expect(p.place.housePart).toBe('1300 PERDIDO ST');
    expect(geocoderUrl('x')).toContain('layers=Census%20Tracts%2CCounties');
  });
  it('01:2.4 the no-match fixture gives no match', () => {
    expect(parseGeocoder(loadFixture('geocoder/no-match.json'))).toEqual({ kind: 'no-match' });
  });
  it('01:3.2 the flood query asks for four fields and never EFF_DATE; 01:3.3 an error body is an error', () => {
    const u = new URL(floodUrl(-90, 30));
    expect(u.searchParams.get('outFields')).toBe(FLOOD_FIELDS);
    expect(u.toString()).not.toContain('EFF_DATE');
    expect(() => parseFlood(loadFixture('nfhl/eff-date-error.json'))).toThrow();
    expect(parseFlood(loadFixture('nfhl/perdido.json'))).toHaveLength(1);
  });
  it('01:4.2 the risk index fixture has NRI_VER and 18 ratings; an empty body gives null', () => {
    const n = parseNri(loadFixture('nri/perdido-tract.json'));
    expect(n?.NRI_VER).toBe('December 2025');
    expect(Object.keys(n!.ratings)).toHaveLength(18);
    expect(parseNri(loadFixture('nri/empty.json'))).toBeNull();
    expect(new URL(nriUrl('22071013400')).searchParams.get('where')).toBe("TRACTFIPS='22071013400'");
  });
  it('01:5.1 the disaster page parses', () => {
    const p = parseDisasterPage(loadFixture('disasters/orleans-page-1.json'));
    expect(p.count).toBe(39);
    expect(p.rows).toHaveLength(39);
  });
  it('01:10.2 the claims query selects only yearOfLoss', () => {
    const u = new URL(claimsUrl('70112'));
    expect(u.searchParams.get('$select')).toBe('yearOfLoss');
    expect(u.toString()).not.toContain('apply');
    expect(parseClaimsPage(loadFixture('claims/70112-page-1.json')).rows).toHaveLength(1000);
  });
  it('01:6.15 the inventory metadata gives the update date', () => {
    expect(parseNylslMetadata(loadFixture('nylsl/metadata.json'))).toBe('2026-10-06');
  });
  it('01:6.4 rows that do not match are dropped', () => {
    const rows = parseNylsl(loadFixture('nylsl/edited-address-lead.json'), '16 EXAMPLE AVE', '14202');
    expect(rows).toHaveLength(1);
    expect(parseNylsl(loadFixture('nylsl/edited-address-lead.json'), '18 EXAMPLE AVE', '14202')).toHaveLength(0);
    expect(parseNylsl(loadFixture('nylsl/edited-street-level.json'), '18 EXAMPLE AVE', '14202')[0]?.match).toBe('street');
  });
  it('P01.9: every address value in the inventory query sits inside a literal', () => {
    fc.assert(
      fc.property(arbAnyText, fc.stringMatching(/^\d{5}$/), (housePart, zip) => {
        const where = nylslWhere(housePart, zip);
        const m = /^zip_code=('(?:[^']|'')*') AND upper\(street_address\) like ('(?:[^']|'')*')$/.exec(where);
        expect(m).not.toBeNull();
        expect(readLiteral(m![1]!)).toBe(zip);
        expect(readLiteral(m![2]!)).toBe(`%${streetCore(housePart)}%`);
        expect(streetCore(housePart)).toMatch(/^[A-Z0-9 ]*$/);
        expect(nylslUrl(housePart, zip).startsWith('https://')).toBe(true);
      }),
    );
  });
});

describe('classification', () => {
  it('P01.12: the flood finding and the insurance flag hold if and only if some feature is "T"', () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({ FLD_ZONE: fc.constantFrom('AE', 'X', 'VE', null), ZONE_SUBTY: fc.option(fc.string()), SFHA_TF: fc.constantFrom('T', 'F', '', 'x', null), DFIRM_ID: fc.constant('22071C') }), { maxLength: 4 }),
        (features) => {
          const out = classifyFlood(features, ctx());
          const anyT = features.some((f) => f.SFHA_TF === 'T');
          expect(out.floodInsuranceStatement).toBe(anyT);
          expect(out.finding !== null).toBe(anyT);
          expect(out.quiet !== null).toBe(!anyT);
        },
      ),
    );
  });
  it('01:3.5 the Perdido flood zone is a quiet room: zone X behind a levee', () => {
    const out = classifyFlood(parseFlood(loadFixture('nfhl/perdido.json')), ctx());
    expect(out.quiet?.line).toBe(
      'The FEMA flood map puts this address in flood zone X, outside the special flood hazard area. Zone subtype: AREA WITH REDUCED FLOOD RISK DUE TO LEVEE.',
    );
    expect(FLOOD_INSURANCE_LINE).toContain('requires flood insurance');
  });
  it('P01.10: 18 distinct hazards; a finding if and only if Very High or Relatively High', () => {
    const ratings = fc.constantFrom('Very High', 'Relatively High', 'Relatively Moderate', 'Relatively Low', 'Very Low', 'No Rating', 'Not Applicable', 'Insufficient Data', '', null);
    const base = parseNri(loadFixture('nri/perdido-tract.json'))!;
    fc.assert(
      fc.property(fc.array(ratings, { minLength: 18, maxLength: 18 }), (rs) => {
        const r = { ...base, ratings: Object.fromEntries(Object.keys(base.ratings).map((k, i) => [k, rs[i] ?? null])) as typeof base.ratings };
        const out = classifyHazards(r, ctx());
        const all = [...out.findings, ...out.quiet];
        expect(new Set(all.map((x) => x.hazard)).size).toBe(18);
        for (const f of out.findings) expect(['Very High', 'Relatively High']).toContain(f.record.rating);
        for (const q of out.quiet) expect(['Very High', 'Relatively High']).not.toContain(q.record.rating);
      }),
    );
  });
  it('01:4.3 the Perdido tract: hurricane Very High and four Relatively High findings', () => {
    const out = classifyHazards(parseNri(loadFixture('nri/perdido-tract.json'))!, ctx());
    expect(out.findings.map((f) => f.hazard)).toEqual(['HRCN', 'CWAV', 'HAIL', 'LTNG', 'IFLD']);
    expect(out.findings[0]!.line).toBe('The FEMA National Risk Index (December 2025) rates this census tract Very High for hurricane.');
    expect(out.quiet).toHaveLength(13);
  });
  it('P01.11: distinct count, newest date and title, no finding', () => {
    const arbRow = fc.record({
      disasterNumber: fc.integer({ min: 1, max: 12 }),
      declarationType: fc.constant('DR'),
      incidentType: fc.constantFrom('Hurricane', 'Flood', 'Fire'),
      declarationTitle: fc.constantFrom('HURRICANE IDA', 'SEVERE STORMS', 'FLOODING'),
      declarationDate: fc.date({ min: new Date('1960-01-01'), max: new Date('2026-11-01'), noInvalidDate: true }).map((d) => d.toISOString()),
      incidentBeginDate: fc.constant(null),
    });
    fc.assert(
      fc.property(fc.array(arbRow, { minLength: 1, maxLength: 30 }), (rows: Declaration[]) => {
        const out = classifyDisasters({ count: rows.length, rows, complete: true }, 'this parish', ctx());
        const distinct = new Set(rows.map((r) => r.disasterNumber)).size;
        expect(out.quiet.record.count).toBe(distinct);
        const sum = Object.entries(out.fact!.record).filter(([k]) => k.startsWith('type: ')).reduce((a, [, n]) => a + Number(n), 0);
        expect(sum).toBe(distinct);
        expect(out.quiet.line).not.toBe(FALLBACK_LINE);
        expect(out.quiet.line).toContain('this parish');
      }),
    );
  });
  it('01:5.4 the Orleans fixture gives the quiet room with this parish', () => {
    const p = parseDisasterPage(loadFixture('disasters/orleans-page-1.json'));
    const out = classifyDisasters({ ...p, complete: true }, 'this parish', ctx());
    expect(out.quiet.line).toMatch(/^FEMA lists \d+ federal disaster declarations for this parish\. The most recent was declared on 2026-01-24: SEVERE WINTER STORM\.$/);
  });
  it('01:6.8 the edited lead row makes a finding with no date recorded for "0"', () => {
    const rows = parseNylsl(loadFixture('nylsl/edited-address-lead.json'), '16 EXAMPLE AVE', '14202');
    const out = classifyServiceLine(rows, { ...ctx(), currentYear: 2026, linkFor: () => 'https://example.org/r' });
    expect(out.finding?.line).toBe(
      'The New York inventory lists the service line at this address as lead. Customer side: Lead including lead-lined. Public side: Copper. Public side installed: 1950-01-01. Customer side installed: no date recorded.',
    );
  });
  it('P01.7: street rows are used only without address rows, and the most serious category wins in any row order', () => {
    const arbRow = fc.record({
      spelling: fc.constantFrom(...TABLE_SPELLINGS, ['', 'unknown'] as const, ['Err:508', 'unknown'] as const),
      street: fc.boolean(),
    });
    const lc = { ...ctx(), currentYear: 2026, linkFor: () => 'https://example.org/r' as const };
    fc.assert(
      fc.property(fc.array(arbRow, { minLength: 1, maxLength: 8 }), fc.infiniteStream(fc.nat()), (spec, seeds) => {
        const rows: MatchedRow[] = spec.map(({ spelling: [sl], street }) => ({
          row: { locality: 'BUFFALO', street_address: street ? 'EXAMPLE AVE' : '16 EXAMPLE AVE', zip_code: '14202', current_public_side_sl: 'Lead', customer_sl_material: 'Unknown', public_sl_installation_or: '0', customer_sl_installation: '0', sl_category: sl, building_type: null, note: null },
          match: street ? 'street' : 'address',
        }));
        const hasAddress = spec.some((r) => !r.street);
        const used = spec.filter((r) => r.street === !hasAddress);
        const expected = SEVERITY.find((c) => used.some((r) => r.spelling[1] === c));
        const shuffled = [...rows];
        const it = seeds[Symbol.iterator]();
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = it.next().value % (i + 1);
          [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
        }
        for (const list of [rows, shuffled]) {
          const out = classifyServiceLine(list, lc);
          const item = (out.finding ?? out.quiet)!;
          expect(item.record.category).toBe(expected);
          expect(item.record.match).toBe(hasAddress ? 'address-level' : 'street-level');
          expect(item.record.rows).toBe(used.length);
          expect(item.scope).toBe(hasAddress ? 'address' : 'street');
        }
      }),
    );
  });
  it('P01.19: unknown lines say not yet identified; street lines say this street and hold no digits', () => {
    const cat = fc.constantFrom('Lead', 'GSLRR', 'Unknown', '', 'Err:508', 'Non-Lead', 'copper', 'Plastic', 'no service', 'Unknown - Lead Status Unknown');
    fc.assert(
      fc.property(cat, fc.boolean(), (sl, street) => {
        const row = { locality: 'BUFFALO', street_address: street ? 'EXAMPLE AVE' : '16 EXAMPLE AVE', zip_code: '14202', current_public_side_sl: 'Lead', customer_sl_material: 'Unknown', public_sl_installation_or: '0', customer_sl_installation: '0', sl_category: sl, building_type: null, note: null };
        const out = classifyServiceLine([{ row, match: street ? 'street' : 'address' }], { ...ctx(), currentYear: 2026, linkFor: () => 'https://example.org/r' });
        const it = (out.finding ?? out.quiet)!;
        if (it.record.category === 'unknown') {
          expect(it.line).toContain('not yet identified');
          expect(it.line).not.toMatch(/safe|lead-free|non-lead/i);
        }
        if (street) {
          expect(it.line).toContain('this street');
          expect(it.line).not.toMatch(/your|\d/i);
        }
        if (/^(copper|plastic)$/i.test(sl) && !street) expect(it.line).toContain(`recorded as ${sl}`);
      }),
    );
  });
  it('P01.13: radon zone 1 is a finding, 2 and 3 quiet, and every line advises testing', () => {
    fc.assert(
      fc.property(fc.oneof(fc.constantFrom(1, 2, 3, 4, 0, '1', 'x'), fc.constant(null)), (z) => {
        const out = classifyRadon({ CountyFIPS: '36029', CountyName: 'Erie', StateName: 'NEW YORK', RadonZone: z }, 'this county', ctx());
        const it = (out.finding ?? out.quiet)!;
        expect(out.finding !== null).toBe(z === 1 || z === '1');
        expect(it.line).toContain(RADON_ADVICE);
        expect(it.line).toContain('this county');
      }),
    );
    expect(classifyRadon(parseRadon(loadFixture('radon/orleans-perdido.json')), 'this parish', ctx()).quiet?.line).toBe(
      "EPA's radon map predicts zone 3 for this parish. EPA advises testing every home for radon.",
    );
  });
  it('P01.14: claim years are sorted, distinct and sum to the rows; incomplete reads give no years', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 1970, max: 2026 }), { maxLength: 60 }), fc.nat(5), fc.boolean(), (years, extra, complete) => {
        const out = classifyClaims({ count: years.length + extra, rows: years, complete }, ctx());
        if (years.length + extra === 0) { expect(out.fact).toBeNull(); return; }
        const ys = out.fact!.years;
        if (!complete || extra > 0) { expect(ys).toBeNull(); return; }
        expect(ys!.reduce((a, y) => a + y.count, 0)).toBe(years.length);
        for (let i = 1; i < ys!.length; i++) expect(ys![i]!.year).toBeGreaterThan(ys![i - 1]!.year);
      }),
    );
  });
  it('01:10.3 the 70112 pages give 1,183 claims in 42 years from 1978 to 2026', () => {
    const rows = [...parseClaimsPage(loadFixture('claims/70112-page-1.json')).rows, ...parseClaimsPage(loadFixture('claims/70112-page-2.json')).rows];
    const out = classifyClaims({ count: 1183, rows, complete: true }, ctx());
    expect(out.fact?.line).toBe('FEMA lists 1,183 flood insurance claims in this ZIP code, in 42 years from 1978 to 2026.');
  });
  it('P01.15: every water system is listed and every line says likely serve', () => {
    fc.assert(
      fc.property(fc.array(fc.record({ PWSID: fc.stringMatching(/^[A-Z]{2}\d{7}$/), PWS_Name: arbAnyText, Symbology_Field: fc.constantFrom('Modeled', 'System Sourced'), Data_Provider_Type: fc.constant(''), Population_Served_Count: fc.constant(10), Detailed_Facility_Report: fc.constant(null) }), { minLength: 1, maxLength: 4 }), (fs) => {
        const fact = classifyWater(fs, ctx())!;
        expect(fact.systems).toHaveLength(fs.length);
        if (fact.line !== FALLBACK_LINE) expect(fact.line).toContain('likely serve');
      }),
    );
    expect(classifyWater(parseWater(loadFixture('water/perdido.json')), ctx())?.line).toBe(
      "NEW ORLEANS CARROLLTON WW (LA1071009) is the water system that likely serves this address, by EPA's service area map.",
    );
  });
});

describe('lookup', () => {
  it('01:11.1 the Perdido lookup gives the bundle from the recordings', async () => {
    const { res } = await runLookup(perdidoSteps(), '1300 Perdido St, New Orleans, LA 70112');
    expect(res.state).toBe('bundle');
    if (res.state !== 'bundle') return;
    const b = res.bundle;
    expect(b.findings.map((f) => f.id)).toEqual(['hazard:HRCN', 'hazard:CWAV', 'hazard:HAIL', 'hazard:LTNG', 'hazard:IFLD']);
    expect(b.floodInsuranceStatement).toBe(false);
    expect(b.checked.map((c) => c.source)).toEqual(['flood', 'nri', 'disasters', 'nylsl', 'water', 'radon', 'claims']);
    expect(b.checked.find((c) => c.source === 'nylsl')?.line).toBe(NYLSL_OUTSIDE_NY);
    expect(b.letterFacts.map((f) => f.kind)).toEqual(['disaster-history', 'water-system']);
    expect(b.quietHouseLine).toBeNull();
  });

  it('01:6.8 the New York example gives the lead finding first and the unknown water system fact', async () => {
    const { res } = await runLookup(exampleNySteps(), '16 Example Ave, Buffalo, NY 14202');
    if (res.state !== 'bundle') throw new Error('no bundle');
    expect(res.bundle.findings[0]?.kind).toBe('service-line');
    expect(res.bundle.letterFacts.some((f) => f.kind === 'water-system-unknown')).toBe(true);
    expect(res.bundle.findings.some((f) => f.kind === 'radon')).toBe(true);
  });

  it('01:2.4 no match calls no record source', async () => {
    const { res, http } = await runLookup([{ match: matchers.geocoder, latencyMs: 10, outcome: { status: 200, fixture: 'geocoder/no-match.json' } }], 'nowhere');
    expect(res.state).toBe('refused');
    expect(http.calls).toHaveLength(1);
  });

  it('01:1.2 an empty address calls nothing', async () => {
    const { res, http } = await runLookup([], '   ');
    expect(res).toEqual({ state: 'refused', message: ADDRESS_HELP });
    expect(http.calls).toHaveLength(0);
  });

  it('P01.16: one result per source, the bundle by 9 s, at most two calls per URL', async () => {
    const outcome = fc.constantFrom<'ok' | '500' | 'err' | 'net'>('ok', '500', 'err', 'net');
    await fc.assert(
      fc.asyncProperty(fc.array(fc.tuple(fc.integer({ min: 0, max: 15_000 }), outcome), { minLength: 8, maxLength: 8 }), async (script) => {
        const base = perdidoSteps();
        const steps: Step[] = base.map((s, i) => {
          if (i === 0) return s;
          const [ms, o] = script[i]!;
          const out = o === 'ok' ? s.outcome : o === '500' ? { status: 500, json: {} } : o === 'err' ? { status: 200, json: { error: { code: 400 } } } : ('network-error' as const);
          return { ...s, latencyMs: ms, outcome: out };
        });
        const clock = new FakeClock(NOW);
        const http = new FakeHttp(clock, steps);
        const svc = createRecordsService({ clock, http, logger: new CaptureLogger(), currentYear: 2026 });
        let doneAt = -1;
        const p = svc.lookup('1300 Perdido St, New Orleans, LA 70112').then((r) => {
          doneAt = clock.now();
          return r;
        });
        await clock.runAll();
        const r = await p;
        if (r.state !== 'bundle') throw new Error('no bundle');
        expect(r.bundle.checked).toHaveLength(7);
        expect(doneAt - NOW).toBeLessThanOrEqual(9_000);
        const perUrl = new Map<string, number>();
        for (const c of http.calls) perUrl.set(c.url.toString(), (perUrl.get(c.url.toString()) ?? 0) + 1);
        for (const n of perUrl.values()) expect(n).toBeLessThanOrEqual(2);
        for (const line of lines(r.bundle)) {
          expect(line).not.toMatch(BANNED_WORDS);
          expect(line).not.toMatch(/[!\u2013\u2014]/);
        }
      }),
      { numRuns: 40 },
    );
  });

  it('P01.18: P01.20: P01.21: recorded values cannot carry banned words, unknown numbers or missing links into a line', async () => {
    await fc.assert(
      fc.asyncProperty(arbAnyText, arbAnyText, async (title, name) => {
        const orleans = loadFixture('disasters/orleans-page-1.json') as { DisasterDeclarationsSummaries: Record<string, unknown>[] };
        orleans.DisasterDeclarationsSummaries[0]!.declarationTitle = title;
        const water = loadFixture('water/perdido.json') as { features: { attributes: Record<string, unknown> }[] };
        water.features[0]!.attributes.PWS_Name = name;
        const steps = perdidoSteps().map((s) =>
          s.match === matchers.disasters ? { ...s, outcome: { status: 200, json: orleans } } : s.match === matchers.water ? { ...s, outcome: { status: 200, json: water } } : s,
        );
        const { res } = await runLookup(steps, '1300 Perdido St, New Orleans, LA 70112');
        if (res.state !== 'bundle') throw new Error('no bundle');
        const items: (Finding | QuietRoom | RecordBundle['letterFacts'][number])[] = [...res.bundle.findings, ...res.bundle.quietRooms, ...res.bundle.letterFacts];
        for (const it of items) {
          expect(it.line).not.toMatch(BANNED_WORDS);
          expect(it.link.startsWith('https://')).toBe(true);
          const known = recordTokens(it.record);
          for (const t of numbersAndDates(it.line)) expect(known.has(t)).toBe(true);
          if (it.scope !== 'address' && it.scope !== 'point') expect(it.line).not.toMatch(BUILDING_PHRASES);
        }
      }),
      { numRuns: 40 },
    );
  });

  it('P01.23: a house with no finding reads the quiet house line and lists every source', async () => {
    const steps = perdidoSteps().map((s) => (s.match === matchers.nri ? { ...s, outcome: { status: 200, fixture: 'nri/empty.json' } } : s));
    const { res } = await runLookup(steps, '1300 Perdido St, New Orleans, LA 70112');
    if (res.state !== 'bundle') throw new Error('no bundle');
    expect(res.bundle.findings).toHaveLength(0);
    expect(res.bundle.quietHouseLine).toBe('No high ratings on these records.');
    expect(res.bundle.checked).toHaveLength(7);
  });

  it('P01.22: the log holds no part of the address, ZIP or point', async () => {
    await fc.assert(
      fc.asyncProperty(arbHousePart, async (hp) => {
        const logger = new CaptureLogger();
        const address = `${hp.text}, New Orleans, LA 70112`;
        await runLookup(perdidoSteps(), address, logger);
        const text = logger.text();
        for (const tok of address.split(/[\s,]+/)) if (tok.length > 2 && !/^(New|Orleans)$/.test(tok)) expect(text).not.toContain(tok);
        expect(text).not.toContain('70112');
        expect(text).not.toContain('-90.07');
        expect(text).not.toContain('29.95');
      }),
      { numRuns: 20 },
    );
  });

  it('P01.24: claims are pending or final, and the claims call returns the same result with one source call', async () => {
    const clock = new FakeClock(NOW);
    const steps = perdidoSteps().map((s) => (s.match.toString().includes('claims') ? { ...s, latencyMs: 8_000 } : s));
    const http = new FakeHttp(clock, steps);
    const svc = createRecordsService({ clock, http, logger: new CaptureLogger(), currentYear: 2026 });
    const p = svc.lookup('1300 Perdido St, New Orleans, LA 70112');
    await clock.advance(1_000);
    const r = await p;
    if (r.state !== 'bundle') throw new Error('no bundle');
    expect(r.bundle.claims.state).toBe('pending');
    const c = svc.claims('70112');
    await clock.runAll();
    const facts = await c;
    expect(facts.state).toBe('answered');
    expect(http.calls.filter((x) => matchers.claims(x.url) && (x.url.searchParams.get('$skip') ?? '0') === '0')).toHaveLength(1);
  });

  it('01:11.6 a network error is retried once', async () => {
    const clock = new FakeClock(NOW);
    let n = 0;
    const http = {
      async get(url: string) {
        if (new URL(url).hostname === 'geocoding.geo.census.gov') {
          n++;
          throw new NetworkError();
        }
        throw new Error('unscripted');
      },
    };
    const svc = createRecordsService({ clock, http, logger: new CaptureLogger() });
    const p = svc.lookup('1300 Perdido St');
    await clock.runAll();
    expect((await p).state).toBe('refused');
    expect(n).toBe(2);
  });
});
