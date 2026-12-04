// Spec 05 task 3.1: the three tools answer with counts only (05:2.3 to 2.6, P05.1, P05.3, P05.4).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { BANNED_WORDS, BUILDING_PHRASES, type ClaimsFacts, createRecordsService, type RecordBundle, type RecordsService, realClock, silentLogger } from '@what-haunts/records';
import { fixtureHttp } from '../../web/src/clients.ts';
import { SAMPLES } from '../../web/src/samples.ts';
import { callTool, claimsSummary, COUNT_ONLY, explainGhost, summarize } from '../src/tools.ts';

const perdido = SAMPLES.find((s) => s.id === 'perdido')!;
const fixtureService = (): RecordsService => createRecordsService({ clock: realClock, http: fixtureHttp(perdido.routes), logger: silentLogger, currentYear: 2026 });

async function bundle(): Promise<RecordBundle> {
  const r = await fixtureService().lookup(perdido.address);
  if (r.state !== 'bundle') throw new Error('no bundle');
  return r.bundle;
}

function spy(): RecordsService & { calls: number } {
  const s = {
    calls: 0,
    async lookup() {
      s.calls++;
      throw new Error('no call expected');
    },
    async claims() {
      s.calls++;
      throw new Error('no call expected');
    },
  };
  return s;
}

const textOf = (r: { content: Array<{ text: string }> }) => r.content.map((c) => c.text).join('\n');

describe('records_for_address', () => {
  it('05:2.3 answers for 1300 Perdido St with the ghost names, counts and sources, and no place value', async () => {
    const r = await callTool('records_for_address', { address: perdido.address }, { svc: fixtureService() });
    expect(r.isError).toBeUndefined();
    const s = JSON.parse(textOf(r));
    expect(s.ghosts.map((g: { name: string }) => g.name)).toEqual(['The Shutter Puller', 'The Frost on the Glass', 'The Roof Drummer', 'The Spark on the Ridge', 'The Rising Water']);
    expect(s.ghosts[0]).toMatchObject({ kind: 'hazard', source: 'FEMA National Risk Index', scope: 'this census tract', rating: 'Very High' });
    expect(s.disasterDeclarations).toBe(39);
    expect(s.declarationsScope).toBe('this parish');
    expect(s.floodInsuranceStatement).toBe(false);
    expect(s.sources).toHaveLength(7);
    const t = textOf(r);
    for (const v of ['1300', 'PERDIDO', '70112', '22071', '29.9', '-90.0']) expect(t).not.toContain(v);
  });

  it('H1 H4 tool text holds no building phrase and no banned word', async () => {
    const t = textOf(await callTool('records_for_address', { address: perdido.address }, { svc: fixtureService() }));
    expect(t).not.toMatch(BANNED_WORDS);
    expect(t).not.toMatch(BUILDING_PHRASES);
  });

  it('P05.1: for any place values and any subset of findings, the summary holds no address, ZIP code, tract, county code, coordinates or date', async () => {
    const base = await bundle();
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          house: fc.integer({ min: 1, max: 99_999 }),
          street: fc.constantFrom('EXAMPLE', 'OTHER', 'EXAMPLEMOOR'),
          zip: fc.integer({ min: 10_000, max: 99_999 }).map(String),
          tract: fc.integer({ min: 0, max: 999_999 }).map((n) => `22071${String(n).padStart(6, '0')}`),
          county: fc.integer({ min: 1_000, max: 56_999 }).map((n) => String(n).padStart(5, '0')),
          x: fc.double({ min: -124, max: -67, noNaN: true }),
          y: fc.double({ min: 25, max: 49, noNaN: true }),
          keep: fc.array(fc.boolean(), { minLength: base.findings.length, maxLength: base.findings.length }),
        }),
        async (p) => {
          const b: RecordBundle = {
            ...base,
            findings: base.findings.filter((_, i) => p.keep[i]),
            place: { ...base.place, matchedAddress: `${p.house} ${p.street} ST, NEW ORLEANS, LA, ${p.zip}`, housePart: `${p.house} ${p.street} ST`, zip5: p.zip, tract: p.tract, countyFips: p.county, x: p.x, y: p.y },
          };
          const t = JSON.stringify(summarize(b));
          for (const v of [b.place.housePart, b.place.zip5!, b.place.tract, b.place.countyFips, p.x.toFixed(4), p.y.toFixed(4)]) expect(t).not.toContain(v);
          expect(t).not.toMatch(/\d{4}-\d{2}/);
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe('claims_count', () => {
  it('05:2.4 answers 1,183 claims in 42 years for the test ZIP code, with no ZIP code and no year', async () => {
    const r = await callTool('claims_count', { zip5: '70112' }, { svc: fixtureService() });
    expect(JSON.parse(textOf(r))).toEqual({ claims: 1183, yearsWithClaims: 42, scope: 'in this ZIP code' });
    expect(textOf(r)).not.toMatch(/70112|19\d\d|20\d\d/);
  });

  it('P05.3: for any claims fact, the answer is exactly claims, yearsWithClaims and scope, and holds no year', () => {
    const years = fc.uniqueArray(fc.integer({ min: 1978, max: 2026 }), { maxLength: 49 }).chain((ys) =>
      fc.tuple(fc.constant(ys), fc.array(fc.integer({ min: 0, max: 500 }), { minLength: ys.length, maxLength: ys.length })),
    );
    fc.assert(
      fc.property(years, fc.boolean(), ([ys, counts], nullYears) => {
        const yc = ys.map((year, i) => ({ year, count: counts[i]! }));
        const count = yc.reduce((s, y) => s + y.count, 0);
        const facts: ClaimsFacts = {
          state: 'answered',
          fact: { kind: 'nfip-claims', id: 'nfip', source: 'claims', scope: 'zip', line: 'x', record: { zip5: '70112' }, link: 'https://www.fema.gov/x', fetchedAt: '2026-12-03T00:00:00Z', count, years: nullYears ? null : yc },
        };
        const s = claimsSummary(facts);
        expect(typeof s).toBe('object');
        expect(Object.keys(s as object).sort()).toEqual(['claims', 'scope', 'yearsWithClaims']);
        const o = s as { claims: number; yearsWithClaims: number | null; scope: string };
        expect(o.claims).toBe(count);
        expect(o.scope).toBe('in this ZIP code');
        if (o.yearsWithClaims !== null) expect(o.yearsWithClaims).toBeLessThan(1978);
        expect(JSON.stringify(s)).not.toContain('70112');
      }),
      { numRuns: 200 },
    );
  });
});

describe('explain_ghost', () => {
  it('05:2.5 explains a hazard ghost by name or code, and the four other ghosts, with no network call', async () => {
    const svc = spy();
    const r = await callTool('explain_ghost', { ghost: 'HRCN' }, { svc });
    expect(JSON.parse(textOf(r))).toMatchObject({ name: 'The Shutter Puller', scope: 'this census tract', room: 'Roof, eaves and shutters' });
    expect(JSON.parse(textOf(r)).link).toMatch(/^https:\/\//);
    expect(explainGhost('the shutter puller')?.name).toBe('The Shutter Puller');
    for (const g of ['The Pipe Keeper', 'The Unnamed Pipe', 'The Cellar Breath', 'The Floorboard Tide']) expect(explainGhost(g)?.link).toMatch(/^https:\/\//);
    expect(explainGhost('The Unnamed Pipe')!.ratingRule).toContain('not yet identified');
    expect((await callTool('explain_ghost', { ghost: 'Nobody' }, { svc })).isError).toBe(true);
    expect(svc.calls).toBe(0);
  });

  it('06:12.4 accepts plain words such as radon, flood, lead and hurricane, and its error lists hazard codes and ghost names', async () => {
    const svc = spy();
    expect(explainGhost('radon')?.name).toBe('The Cellar Breath');
    expect(explainGhost('Radon zone')?.name).toBe('The Cellar Breath');
    expect(explainGhost('flood')?.name).toBe('The Floorboard Tide');
    expect(explainGhost('flood zone')?.name).toBe('The Floorboard Tide');
    expect(explainGhost('lead')?.name).toBe('The Pipe Keeper');
    expect(explainGhost('lead service line')?.name).toBe('The Pipe Keeper');
    expect(explainGhost('hurricane')?.name).toBe('The Shutter Puller');
    expect(explainGhost('Hurricanes')?.name).toBe('The Shutter Puller');
    expect(explainGhost('tornadoes')?.name).toBe('The Funnel in the Chimney');
    expect(explainGhost('wildfire')?.name).toBe('The Smoke at the Eaves');
    expect(explainGhost('inland flooding')?.name).toBe('The Rising Water');
    const r = await callTool('explain_ghost', { ghost: 'Nobody' }, { svc });
    expect(r.isError).toBe(true);
    const msg = textOf(r);
    for (const code of ['AVLN', 'CFLD', 'HRCN', 'IFLD', 'WNTW']) expect(msg).toContain(code);
    for (const name of ['The Shutter Puller', 'The Pipe Keeper', 'The Cellar Breath', 'The Floorboard Tide', 'The Unnamed Pipe']) expect(msg).toContain(name);
    expect(msg).toContain('radon');
    const answered = await callTool('explain_ghost', { ghost: 'radon' }, { svc });
    expect(answered.isError).toBeUndefined();
    expect(JSON.parse(textOf(answered)).room).toBe('Basement and cellar');
    expect(svc.calls).toBe(0);
  });
});

describe('refusals', () => {
  it('05:2.6 an extra argument, a quasi-identifier field or a bad ZIP is refused before any source call', async () => {
    const svc = spy();
    expect(await callTool('records_for_address', { address: perdido.address, fields: 'Locid' }, { svc })).toEqual({ content: [{ type: 'text', text: COUNT_ONLY }], isError: true });
    expect((await callTool('records_for_address', { address: 'tract of 1300 Perdido St' }, { svc })).isError).toBe(true);
    expect((await callTool('claims_count', { zip5: '7011' }, { svc })).isError).toBe(true);
    expect((await callTool('claims_count', { zip5: '70112', with: 'date of loss' }, { svc })).isError).toBe(true);
    expect((await callTool('no_such_tool', {}, { svc })).isError).toBe(true);
    expect(svc.calls).toBe(0);
  });

  it('P05.4: for any arguments with a key outside the schema, or a value naming a quasi-identifier field, the server refuses and calls no source', async () => {
    const tool = fc.constantFrom('records_for_address', 'claims_count', 'explain_ghost');
    const field = fc.constantFrom('Locid', 'tract', 'GEOID', 'coordinates', 'latitude', 'longitude', 'matched address', 'house number', 'street_address', 'zip_code', 'date of loss', 'ip address');
    const extraKey = fc.string({ minLength: 1, maxLength: 12 }).filter((k) => !['address', 'zip5', 'ghost'].includes(k));
    await fc.assert(
      fc.asyncProperty(tool, fc.oneof(fc.tuple(extraKey, fc.string()).map(([k, v]) => ({ kind: 'key' as const, k, v })), field.map((f) => ({ kind: 'field' as const, f }))), async (name, bad) => {
        const svc = spy();
        const key = name === 'records_for_address' ? 'address' : name === 'claims_count' ? 'zip5' : 'ghost';
        const good = name === 'claims_count' ? '70112' : name === 'explain_ghost' ? 'HRCN' : perdido.address;
        const args = bad.kind === 'key' ? { [key]: good, [bad.k]: bad.v } : { [key]: `${good} ${bad.f}` };
        const r = await callTool(name, args, { svc });
        expect(r.isError).toBe(true);
        expect(svc.calls).toBe(0);
      }),
      { numRuns: 200 },
    );
  });
});
