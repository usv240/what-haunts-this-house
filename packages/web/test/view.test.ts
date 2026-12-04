// Spec 02 tasks 1.1, 1.2, 1.3 and 2.2; spec 01 task 16.2.
import { BANNED_WORDS, HAZARDS, type HazardCode, type RecordBundle } from '@what-haunts/records';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { jsonpGet, jsonpUrl, type ScriptHost } from '../src/direct/jsonp.ts';
import { browserHttpClient } from '../src/direct/http.ts';
import { ghostName, HAZARD_ROOM, roomFor, ROOMS } from '../src/rooms.ts';
import { sampleBundle } from './helpers.ts';
import { TERMS } from '../src/terms.ts';
import { viewModel } from '../src/view.ts';


describe('rooms and names', () => {
  it('02:3.2 every hazard and kind has exactly one room, by the table', () => {
    for (const [code] of HAZARDS) expect(ROOMS).toContain(roomFor({ kind: 'hazard', hazard: code }));
    expect(roomFor({ kind: 'service-line' })).toBe('basement');
    expect(roomFor({ kind: 'radon' })).toBe('basement');
    expect(roomFor({ kind: 'flood-zone' })).toBe('ground');
    expect(roomFor({ kind: 'disaster-history' })).toBe('attic');
    expect(HAZARD_ROOM.WFIR).toBe('roof');
    expect(HAZARD_ROOM.HRCN).toBe('roof');
  });
  it('02:3.4 ghost names are distinct and plain', () => {
    const names = HAZARDS.map(([c]) => ghostName({ kind: 'hazard', hazard: c as HazardCode, record: {} }));
    names.push(ghostName({ kind: 'flood-zone', record: {} }), ghostName({ kind: 'radon', record: {} }), ghostName({ kind: 'service-line', record: { category: 'lead' } }), ghostName({ kind: 'service-line', record: { category: 'unknown' } }));
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) expect(n).not.toMatch(/[!\u2013\u2014]|safe/i);
  });
  it('02:6.1 every term has a plain definition', () => {
    // 06:4.5 added lead service line.
    expect(Object.keys(TERMS)).toHaveLength(11);
    for (const d of Object.values(TERMS)) {
      expect(d).not.toMatch(BANNED_WORDS);
      expect(d).not.toMatch(/[!\u2013\u2014]/);
    }
  });
});

describe('samples', () => {
  it('02:2.1 the Perdido sample: five hazard ghosts, zone X quiet, radon zone 3, disasters, water system', async () => {
    const b = await sampleBundle('perdido');
    expect(b.findings.map((f) => f.id)).toEqual(['hazard:HRCN', 'hazard:CWAV', 'hazard:HAIL', 'hazard:LTNG', 'hazard:IFLD']);
    expect(b.quietRooms.some((q) => q.kind === 'flood-zone' && q.line.includes('zone X'))).toBe(true);
    expect(b.quietRooms.some((q) => q.kind === 'radon' && q.line.includes('zone 3'))).toBe(true);
    expect(b.letterFacts.map((f) => f.kind)).toEqual(['disaster-history', 'water-system']);
    expect(b.claims.state).toBe('answered');
  });
  it('02:2.2 02:2.5 the New York sample: the lead ghost, radon zone 1, and no claims recording', async () => {
    const b = await sampleBundle('example-ny');
    expect(b.findings[0]?.kind).toBe('service-line');
    expect(b.findings.some((f) => f.kind === 'radon')).toBe(true);
    expect(b.checked.find((c) => c.source === 'claims')?.line).toBe('This sample has no recording for this source.');
    expect(b.letterFacts.some((f) => f.kind === 'water-system')).toBe(true);
  });
});

describe('view model', () => {
  it('P02.1: P02.4: P02.5: every item drawn once in its room; flood sentence iff the flag; quiet house with every source', async () => {
    const base = await sampleBundle('perdido');
    const ny = await sampleBundle('example-ny');
    await fc.assert(
      fc.asyncProperty(fc.constantFrom(base, ny), fc.boolean(), fc.boolean(), async (b, flag, empty) => {
        const bundle: RecordBundle = { ...b, floodInsuranceStatement: flag, findings: empty ? [] : b.findings, quietHouseLine: empty ? 'No high ratings on these records.' : null };
        const vm = viewModel(bundle);
        expect(vm.ghosts).toHaveLength(bundle.findings.length);
        // 06:6.1: the disaster declarations are counted in the attic, not a quiet room.
        expect(vm.quiet.length + vm.counted.length).toBe(bundle.quietRooms.length);
        expect(vm.counted.every((c) => c.room === 'attic' && c.item.kind === 'disaster-history')).toBe(true);
        for (const g of vm.ghosts) expect(vm.byRoom[g.room].ghosts).toContain(g);
        expect(ROOMS.reduce((n, r) => n + vm.byRoom[r].ghosts.length, 0)).toBe(vm.ghosts.length);
        expect(vm.floodInsurance !== null).toBe(flag);
        if (empty) {
          expect(vm.quietHouse).toBe('No high ratings on these records.');
          expect(vm.checked).toHaveLength(7);
        }
      }),
      { numRuns: 20 },
    );
  });
});

class FakeScript {
  src = '';
  async = false;
  referrerPolicy = '';
  onerror: ((e: unknown) => void) | null = null;
  removed = false;
  remove(): void {
    this.removed = true;
  }
}
function fakeDoc(): { doc: ScriptHost; scripts: FakeScript[] } {
  const scripts: FakeScript[] = [];
  return {
    scripts,
    doc: { createElement: () => new FakeScript(), head: { appendChild: (n: unknown) => scripts.push(n as FakeScript) } } as unknown as ScriptHost,
  };
}

describe('JSONP geocoder client', () => {
  const url = 'https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress?address=x&format=json';
  it('P01.28: only the callback made for the request, with an object, is accepted, and it is cleaned up', async () => {
    await fc.assert(
      fc.asyncProperty(fc.oneof(fc.object(), fc.string(), fc.integer(), fc.constant(null), fc.array(fc.nat())), fc.boolean(), async (reply, wrongName) => {
        const { doc, scripts } = fakeDoc();
        const win: Record<string, unknown> = {};
        const p = jsonpGet(url, new AbortController().signal, doc, win, 'whth_test');
        const s = scripts[0]!;
        expect(new URL(s.src).searchParams.get('format')).toBe('jsonp');
        expect(new URL(s.src).searchParams.get('callback')).toBe('whth_test');
        if (wrongName) {
          (win.whth_other as ((d: unknown) => void) | undefined)?.(reply);
          s.onerror?.({});
          await expect(p).rejects.toThrow();
        } else {
          (win.whth_test as (d: unknown) => void)(reply);
          const ok = typeof reply === 'object' && reply !== null && !Array.isArray(reply);
          if (ok) expect((await p).json).toEqual(reply);
          else await expect(p).rejects.toThrow();
        }
        expect(s.removed).toBe(true);
        await Promise.resolve();
        expect(win.whth_test).toBeUndefined();
      }),
      { numRuns: 60 },
    );
  });
  it('01:18.3 an abort removes the tag', async () => {
    const { doc, scripts } = fakeDoc();
    const ctl = new AbortController();
    const p = jsonpGet(url, ctl.signal, doc, {}, 'whth_a');
    ctl.abort();
    await expect(p).rejects.toThrow();
    expect(scripts[0]!.removed).toBe(true);
    expect(jsonpUrl(url, 'n')).toContain('callback=n');
  });
  it('01:18.2 geocoder URLs go by script, others by fetch with no credentials', async () => {
    const { doc, scripts } = fakeDoc();
    const seen: RequestInit[] = [];
    const fetchImpl = (async (_u: string, init: RequestInit) => {
      seen.push(init);
      return new Response('{}', { status: 200 });
    }) as unknown as typeof fetch;
    const http = browserHttpClient({ doc, win: {}, fetchImpl });
    void http.get(url, { signal: new AbortController().signal }).catch(() => {});
    await http.get('https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries', { signal: new AbortController().signal });
    expect(scripts).toHaveLength(1);
    expect(seen[0]!.credentials).toBe('omit');
  });
});
