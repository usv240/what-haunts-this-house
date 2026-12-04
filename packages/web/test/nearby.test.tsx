// Spec 06 tasks 2.2 and 2.3: the nearby counts in the basement card, and the population line.
import { BUILDING_PHRASES, COVERED_SYSTEMS, createRecordsService, NEARBY_FEW_LINE, realClock, type RecordBundle, silentLogger } from '@what-haunts/records';
import { JSDOM } from 'jsdom';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import claimsA from '../../../fixtures/claims/70112-page-1.json';
import claimsB from '../../../fixtures/claims/70112-page-2.json';
import orleans from '../../../fixtures/disasters/orleans-page-1.json';
import geoPerdido from '../../../fixtures/geocoder/perdido.json';
import dcFew from '../../../fixtures/lsl-nearby/dc-few.json';
import errorBody from '../../../fixtures/lsl-nearby/error-body.json';
import philly from '../../../fixtures/lsl-nearby/philadelphia-slclass.json';
import saCus from '../../../fixtures/lsl-nearby/san-antonio-cus-mat.json';
import saSys from '../../../fixtures/lsl-nearby/san-antonio-sys-mat.json';
import floodPerdido from '../../../fixtures/nfhl/perdido.json';
import nriPerdido from '../../../fixtures/nri/perdido-tract.json';
import radonPerdido from '../../../fixtures/radon/orleans-perdido.json';
import { cspFor } from '../app/layout.tsx';
import { App } from '../src/App.tsx';
import { fixtureHttp } from '../src/clients.ts';
import { POPULATION_LINE, POPULATION_LINK } from '../src/explain.ts';
import { viewModel } from '../src/view.ts';

const WITHIN = 'within 250 meters of this address';
const sys = (pwsid: string) => COVERED_SYSTEMS.find((s) => s.pwsid === pwsid)!;

/** A synthetic water reply naming one covered system: one attribute row, no address or point. */
const water = (pwsid: string) => ({
  features: [{ attributes: { PWSID: pwsid, PWS_Name: sys(pwsid).name, Symbology_Field: 'System Sourced', Data_Provider_Type: null, Population_Served_Count: 1000, Detailed_Facility_Report: null } }],
});

type Route = readonly [(u: URL) => boolean, unknown];
async function bundleWith(pwsid: string, layer: Array<readonly [string, unknown]>): Promise<RecordBundle> {
  const s = sys(pwsid);
  const routes: Route[] = [
    [(u) => u.hostname === 'geocoding.geo.census.gov', geoPerdido],
    [(u) => u.hostname === 'hazards.fema.gov', floodPerdido],
    [(u) => u.pathname.includes('National_Risk_Index'), nriPerdido],
    [(u) => u.pathname.endsWith('/DisasterDeclarationsSummaries'), orleans],
    [(u) => u.pathname.includes('Water_System_Boundaries'), water(pwsid)],
    [(u) => u.hostname === 'geodata.epa.gov', radonPerdido],
    [(u) => u.pathname.endsWith('/NfipClaims') && (u.searchParams.get('$skip') ?? '0') === '0', claimsA],
    [(u) => u.pathname.endsWith('/NfipClaims'), claimsB],
    ...layer.map(([field, json]): Route => [(u) => `https://${u.hostname}${u.pathname}` === `${s.layer}/query` && u.searchParams.get('groupByFieldsForStatistics') === field, json]),
  ];
  const svc = createRecordsService({ clock: realClock, http: fixtureHttp(routes), logger: silentLogger, currentYear: 2026 });
  const r = await svc.lookup('1300 Perdido St, New Orleans, LA 70112');
  if (r.state !== 'bundle') throw new Error('no bundle');
  return r.bundle;
}

function page(b: RecordBundle | null): Document {
  const initial = b ? { kind: 'shown' as const, bundle: b, sampleNote: null } : { kind: 'idle' as const };
  const html = renderToStaticMarkup(<App initial={initial} mode="direct" />);
  return new JSDOM(`<!doctype html><html lang="en"><body>${html}</body></html>`).window.document;
}
const basement = (d: Document): string => d.querySelector('.room-card .nearby')?.textContent ?? '';

describe('nearby counts on the page', () => {
  it('06:2.3 the basement card shows each class in quotation marks with its count, the total and the H10 sentence', async () => {
    const b = await bundleWith('PA1510001', [['SLClass', philly]]);
    const text = basement(page(b));
    for (const part of ['"Galvanized": 8', '"Lead": 40', '"Non-Lead": 1,981', '"Unknown": 615', `2,644 service lines ${WITHIN}`]) expect(text).toContain(part);
    expect(text).not.toMatch(BUILDING_PHRASES);
    expect(text).not.toMatch(/this street/i);
  });

  it('06:2.3 a two-sided system shows "System side" and "Customer side"', async () => {
    const b = await bundleWith('TX0150018', [
      ['sys_mat', saSys],
      ['cus_mat', saCus],
    ]);
    const text = basement(page(b));
    expect(text).toContain('System side: "Non-Lead": 150, "Unknown": 53');
    expect(text).toContain('Customer side: "Non-Lead": 31, "Unknown": 172');
    expect(text).toContain(`203 service lines ${WITHIN}`);
  });

  it('06:2.4 a total under 10 shows the few sentence and no class counts', async () => {
    const b = await bundleWith('DC0000002', [['Display_Category', dcFew]]);
    const text = basement(page(b));
    expect(text).toContain(NEARBY_FEW_LINE);
    expect(text).not.toContain('Verified Non-Lead');
  });

  it("06:2.5 the card links to the system's lookup page and its layer, with the update date", async () => {
    const b = await bundleWith('PA1510001', [['SLClass', philly]]);
    const d = page(b);
    const card = d.querySelector('.room-card .nearby')!;
    const hrefs = [...card.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('https://water.phila.gov/service-line/');
    expect(hrefs).toContain(sys('PA1510001').layer);
    expect(card.textContent).toContain(sys('PA1510001').updated);
  });

  it('06:2.6 a nearby count adds no ghost', async () => {
    const b = await bundleWith('PA1510001', [['SLClass', philly]]);
    const vm = viewModel(b);
    expect(vm.ghosts.every((g) => g.item.kind !== 'service-line')).toBe(true);
    expect(page(b).querySelectorAll('button.ghost')).toHaveLength(b.findings.length);
  });

  it('06:2.7 a failed layer is named in the card and in the messages, and the house still shows', async () => {
    const b = await bundleWith('PA1510001', [['SLClass', errorBody]]);
    const d = page(b);
    const msg = 'The Philadelphia Water Department service line map sent an error. The other records are below.';
    expect(basement(d)).toContain(msg);
    expect(d.querySelector('.messages')?.textContent).toContain(msg);
    expect(d.querySelectorAll('button.ghost').length).toBeGreaterThan(0);
  });

  it("06:2.1 the static site's connect-src allows each covered layer's host, and no other new host", () => {
    const connect = cspFor('').split('; ').find((d) => d.startsWith('connect-src'))!.split(' ');
    for (const s of COVERED_SYSTEMS) expect(connect).toContain(new URL(s.layer).origin);
    expect(connect.filter((h) => h.startsWith('https://'))).toHaveLength(new Set([...COVERED_SYSTEMS.map((s) => new URL(s.layer).origin), 'https://hazards.fema.gov', 'https://services.arcgis.com', 'https://www.fema.gov', 'https://health.data.ny.gov', 'https://geodata.epa.gov']).size);
  });

  it('06:2.8 the page gives the people served by the covered systems and in New York, with the EPA layer and the read date', () => {
    expect(POPULATION_LINE).toBe(
      "The seven water systems whose service line counts this page reads serve 8,028,492 people, and New York's 1,791 community water systems list 18,094,875 people served, per EPA's community water system service area boundaries, read Dec 3, 2026. A person served by two systems counts twice in the New York sum.",
    );
    expect(POPULATION_LINK).toBe('https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0');
    const d = page(null);
    expect(d.body.textContent).toContain(POPULATION_LINE);
    expect([...d.querySelectorAll('a')].some((a) => a.getAttribute('href') === POPULATION_LINK)).toBe(true);
  });
});
