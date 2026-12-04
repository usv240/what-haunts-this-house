// Spec 02 task 6: fixes from a judge reading the live page (requirements rev 0.3).
import {
  BANNED_WORDS,
  BUILDING_PHRASES,
  classifyHazards,
  type Finding,
  HAZARDS,
  type HazardCode,
  type HttpsUrl,
  type QuietRoom,
  type RecordBundle,
  silentLogger,
} from '@what-haunts/records';
import fc from 'fast-check';
import { JSDOM } from 'jsdom';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App.tsx';
import { LCRR_LINK, NY_ONLY_FIRST_SCREEN, raisedBy, ratingRule } from '../src/explain.ts';
import { roomNumbers } from '../src/House.tsx';
import { SourcePanel } from '../src/SourcePanel.tsx';
import { panelFor, viewModel } from '../src/view.ts';
import { sampleBundle } from './helpers.ts';

function page(b: RecordBundle | null): Document {
  const initial = b ? { kind: 'shown' as const, bundle: b, sampleNote: null } : { kind: 'idle' as const };
  return new JSDOM(renderToStaticMarkup(<App initial={initial} mode="direct" />)).window.document;
}
function panelText(b: RecordBundle, key: string): string {
  const vm = viewModel(b);
  const p = panelFor(vm, key, (f) => f.line, null)!;
  return new JSDOM(renderToStaticMarkup(<SourcePanel panel={p} onClose={() => undefined} />)).window.document.body.textContent ?? '';
}
const card = (doc: Document, label: string): string =>
  [...doc.querySelectorAll('.room-card')].find((c) => c.querySelector('h3')?.textContent?.includes(label))?.textContent ?? '';
const plain = (s: string): void => {
  expect(s).not.toMatch(BANNED_WORDS);
  expect(s).not.toMatch(/[\u2010-\u2015\u2212!]/);
};

/** The Perdido flood quiet room turned into a special flood hazard area finding. */
async function withFloodGhost(): Promise<RecordBundle> {
  const b = await sampleBundle('perdido');
  const q = b.quietRooms.find((x) => x.kind === 'flood-zone')!;
  const f: Finding = { ...q, kind: 'flood-zone', record: { ...q.record, FLD_ZONE: 'AE', SFHA_TF: 'T' }, line: 'The FEMA flood map puts this address in flood zone AE, a special flood hazard area.' };
  return { ...b, findings: [...b.findings, f], quietRooms: b.quietRooms.filter((x) => x !== q), floodInsuranceStatement: true };
}
/** The New York lead finding made a street-level match. */
async function withStreetLine(): Promise<RecordBundle> {
  const b = await sampleBundle('example-ny');
  return { ...b, findings: b.findings.map((f) => (f.kind === 'service-line' ? { ...f, scope: 'street', record: { ...f.record, match: 'street-level' } } : f)) };
}

describe('which record raised each ghost', () => {
  // 06:6.2 moved the sentence out of the room cards and the list: each ghost states its rating once there, and the panel names the record.
  it('P02.7: every ghost names its source and the value that made it a ghost in its panel, and only there', async () => {
    const bundles = [await sampleBundle('perdido'), await sampleBundle('example-ny'), await withFloodGhost(), await withStreetLine()];
    await fc.assert(
      fc.asyncProperty(fc.constantFrom(...bundles), fc.nat(), async (b, pick) => {
        const vm = viewModel(b);
        const doc = page(b);
        const cards = [...doc.querySelectorAll('.room-card')].map((c) => c.textContent ?? '').join(' ');
        const list = doc.querySelector('ol.list')?.textContent ?? '';
        expect(vm.ghosts.length).toBeGreaterThan(0);
        const g = vm.ghosts[pick % vm.ghosts.length]!;
        const line = raisedBy(g.item, b.place.scopeWord);
        expect(g.raisedBy).toBe(line);
        const r = g.item.record;
        if (g.item.kind === 'hazard') {
          expect(line).toContain('FEMA National Risk Index');
          expect(line).toContain(String(r.name));
          expect(line).toContain(String(r.rating));
          expect(line).toContain('this census tract');
        } else if (g.item.kind === 'flood-zone') {
          expect(line).toContain('FEMA flood map');
          expect(line).toContain(`zone ${String(r.FLD_ZONE)}`);
          expect(line).toContain('special flood hazard area');
        } else if (g.item.kind === 'radon') {
          expect(line).toContain('EPA radon zone map');
          expect(line).toContain('zone 1');
          expect(line).toContain(b.place.scopeWord);
        } else {
          expect(line).toContain('New York lead service line inventory');
          if (r.match === 'street-level') {
            expect(line).toContain('this street');
            expect(line).not.toMatch(/your|this address/i);
          } else expect(line).toContain('this address');
        }
        expect(line).not.toMatch(BUILDING_PHRASES);
        plain(line);
        expect(cards).not.toContain(line);
        expect(list).not.toContain(line);
        expect(panelText(b, g.key)).toContain(line);
      }),
      { numRuns: 40 },
    );
  });
});

describe('the quiet flood zone room', () => {
  it('02:3.10 says why it is quiet, names the zone on its chip, and lists the other flood records', async () => {
    const b = await sampleBundle('perdido');
    const vm = viewModel(b);
    const q = vm.quiet.find((x) => x.item.kind === 'flood-zone')!;
    expect(q.note).not.toBeNull();
    const ifld = b.findings.find((f) => f.id === 'hazard:IFLD')!;
    const claims = b.claims.state === 'answered' ? b.claims.fact! : null;
    expect(claims).not.toBeNull();
    const why = q.note!.why;
    expect(why).toContain('zone X');
    expect(why).toContain('outside the special flood hazard area');
    expect(q.note!.others.some((o) => o.includes(ifld.line))).toBe(true);
    expect(q.note!.others).toContain(claims!.line);
    // The Orleans Parish recording has no declaration with incident type Flood, so the count is set here.
    expect(q.note!.others.some((o) => o.includes('incident type Flood'))).toBe(false);
    const withFloods: RecordBundle = { ...b, letterFacts: b.letterFacts.map((f) => (f.kind === 'disaster-history' ? { ...f, record: { ...f.record, 'type: Flood': 3 } } : f)) };
    const fq = viewModel(withFloods).quiet.find((x) => x.item.kind === 'flood-zone')!;
    expect(fq.note!.others).toContain('FEMA lists 3 federal disaster declarations with incident type Flood for this parish.');
    const doc = page(b);
    const ground = card(doc, 'Ground floor');
    expect(ground).toContain('Flood zone: zone X, outside the high-risk area');
    expect(ground).not.toContain('Flood zone: quiet');
    expect(ground).toContain(why);
    for (const o of q.note!.others) expect(ground).toContain(o);
    const quietList = [...doc.querySelectorAll('ol.list')][1]!.textContent ?? '';
    expect(quietList).toContain(why);
    expect(panelText(b, q.key)).toContain(why);
    for (const s of [why, ...q.note!.others]) {
      plain(s);
      expect(s).not.toMatch(BUILDING_PHRASES);
    }
  });

  it('02:3.10 has no note when no other flood record is on file, or when the zone is a ghost', async () => {
    const b = await sampleBundle('perdido');
    const bare: RecordBundle = {
      ...b,
      findings: b.findings.filter((f) => f.hazard !== 'IFLD' && f.hazard !== 'CFLD'),
      claims: { state: 'answered', fact: null, noDataLine: 'FEMA lists no flood insurance claims in this ZIP code.' },
      letterFacts: b.letterFacts.filter((f) => f.kind !== 'disaster-history'),
    };
    expect(viewModel(bare).quiet.find((x) => x.item.kind === 'flood-zone')!.note).toBeNull();
    expect(viewModel(await withFloodGhost()).quiet.some((x) => x.item.kind === 'flood-zone')).toBe(false);
  });
});

describe('how a hazard rating is chosen', () => {
  const RATINGS = ['Very High', 'Relatively High', 'Relatively Moderate', 'Relatively Low', 'Very Low', 'No Rating', 'Not Applicable', 'Insufficient Data'];
  it('P02.8: every risk index panel gives the rule with both values, and a hazard is a ghost iff its own rating is high', async () => {
    const base = await sampleBundle('perdido');
    const rating = fc.oneof(fc.constantFrom(...RATINGS), fc.constant(null));
    const ratings = fc.record(Object.fromEntries(HAZARDS.map(([c]) => [c, rating])) as Record<HazardCode, fc.Arbitrary<string | null>>);
    await fc.assert(
      fc.asyncProperty(ratings, fc.oneof(fc.constantFrom(...RATINGS), fc.constant(null)), async (r, overall) => {
        const ctx = { logger: silentLogger, fetchedAt: '2026-11-20T00:00:00.000Z', link: 'https://hazards.fema.gov/nri/' as HttpsUrl, version: 'December 2025' };
        const out = classifyHazards({ NRI_VER: 'December 2025', RISK_RATNG: overall, ratings: r }, ctx);
        const b: RecordBundle = { ...base, findings: out.findings, quietRooms: [...base.quietRooms.filter((q) => q.kind !== 'hazard'), ...out.quiet] };
        const vm = viewModel(b);
        for (const item of [...out.findings, ...out.quiet] as (Finding | QuietRoom)[]) {
          const own = item.record.rating;
          expect(out.findings.includes(item as Finding)).toBe(own === 'Very High' || own === 'Relatively High');
          const rule = ratingRule(item)!;
          expect(rule).toContain('Very High or Relatively High');
          expect(rule).toContain(`rated ${typeof own === 'string' ? own : 'not recorded'}`);
          expect(rule).toContain(`RISK_RATNG, ${overall ?? 'not recorded'},`);
          plain(rule);
          const key = [...vm.ghosts, ...vm.quiet].find((v) => v.item === item)!.key;
          expect(panelText(b, key)).toContain(rule);
        }
      }),
      { numRuns: 15 },
    );
  });
  it('02:4.5 no rating rule for items that are not from the risk index', async () => {
    const b = await sampleBundle('example-ny');
    for (const it of [...b.findings, ...b.quietRooms].filter((x) => x.kind !== 'hazard')) expect(ratingRule(it)).toBeNull();
  });
});

describe('the lead service line covers New York State only', () => {
  it('02:1.6 the first screen says so, names what an address elsewhere gets, and links the EPA rule', () => {
    const doc = page(null);
    const hero = doc.querySelector('.hero')?.textContent ?? '';
    expect(hero).toContain(NY_ONLY_FIRST_SCREEN);
    expect(NY_ONLY_FIRST_SCREEN).toContain('New York State only');
    expect(NY_ONLY_FIRST_SCREEN).toContain('likely serves');
    expect(LCRR_LINK.startsWith('https://www.epa.gov/')).toBe(true);
    expect(doc.querySelector(`.hero a[href="${LCRR_LINK}"]`)).not.toBeNull();
    plain(hero);
  });

  it('02:3.11 outside New York the basement card says so and names the water system that likely serves the address', async () => {
    const b = await sampleBundle('perdido');
    const water = b.letterFacts.find((f) => f.kind === 'water-system')!;
    const name = water.kind === 'water-system' ? water.systems[0]!.name : '';
    const basement = card(page(b), 'Basement');
    expect(basement).toContain('New York State only');
    expect(basement).toContain('likely serves this address');
    expect(basement).toContain(name);
    expect(basement).not.toMatch(/(?<!likely )serves this address/);
    plain(basement);
    const links = [...page(b).querySelectorAll('.room-card .room-note a')].map((a) => a.getAttribute('href'));
    expect(links).toContain(water.link);
    expect(links).toContain(LCRR_LINK);
    expect(card(page(await sampleBundle('example-ny')), 'Basement')).not.toContain('New York State only');
  });

  it('02:3.11 02:3.8 with no water system, it says EPA shows none, and a note alone still numbers the room', async () => {
    const b = await sampleBundle('perdido');
    const none: RecordBundle = {
      ...b,
      quietRooms: b.quietRooms.filter((q) => q.kind !== 'radon'),
      letterFacts: b.letterFacts.filter((f) => f.kind !== 'water-system'),
      checked: b.checked.map((c) => (c.source === 'water' ? { ...c, result: 'no data' as const } : c)),
    };
    const vm = viewModel(none);
    expect(vm.byRoom.basement.ghosts.length + vm.byRoom.basement.quiet.length).toBe(0);
    expect(roomNumbers(vm).basement).toBeDefined();
    const basement = card(page(none), 'Basement');
    expect(basement).toContain("EPA's service area map shows no community water system at this point.");
  });
});
