// FakeHttp scripts built from the recorded fixtures, for the service tests.
import type { Step } from './fake-http.ts';

export type SourceKey = 'geocoder' | 'flood' | 'nri' | 'disasters' | 'nylsl' | 'nylslMeta' | 'water' | 'radon' | 'claims';

export const matchers: Record<SourceKey, (u: URL) => boolean> = {
  geocoder: (u) => u.hostname === 'geocoding.geo.census.gov',
  flood: (u) => u.hostname === 'hazards.fema.gov',
  nri: (u) => u.pathname.includes('National_Risk_Index'),
  disasters: (u) => u.pathname.endsWith('/DisasterDeclarationsSummaries'),
  nylsl: (u) => u.pathname === '/resource/j63k-4n92.json',
  nylslMeta: (u) => u.pathname === '/api/views/j63k-4n92.json',
  water: (u) => u.pathname.includes('Water_System_Boundaries'),
  radon: (u) => u.hostname === 'geodata.epa.gov',
  claims: (u) => u.pathname.endsWith('/NfipClaims'),
};

const skipIs = (n: number) => (u: URL) => (u.searchParams.get('$skip') ?? '0') === String(n);

/** The test address, 1300 Perdido St, with every source answering from its recording. */
export function perdidoSteps(latencyMs = 50): Step[] {
  return [
    { match: matchers.geocoder, latencyMs, outcome: { status: 200, fixture: 'geocoder/perdido.json' } },
    { match: matchers.flood, latencyMs, outcome: { status: 200, fixture: 'nfhl/perdido.json' } },
    { match: matchers.nri, latencyMs, outcome: { status: 200, fixture: 'nri/perdido-tract.json' } },
    { match: matchers.disasters, latencyMs, outcome: { status: 200, fixture: 'disasters/orleans-page-1.json' } },
    { match: matchers.water, latencyMs, outcome: { status: 200, fixture: 'water/perdido.json' } },
    { match: matchers.radon, latencyMs, outcome: { status: 200, fixture: 'radon/orleans-perdido.json' } },
    { match: (u) => matchers.claims(u) && skipIs(0)(u), latencyMs, outcome: { status: 200, fixture: 'claims/70112-page-1.json' } },
    { match: (u) => matchers.claims(u) && skipIs(1000)(u), latencyMs, outcome: { status: 200, fixture: 'claims/70112-page-2.json' } },
  ];
}

/** The New York example, 16 Example Ave, with the edited geocoder reply and the edited lead row. */
export function exampleNySteps(latencyMs = 50): Step[] {
  return [
    { match: matchers.geocoder, latencyMs, outcome: { status: 200, fixture: 'geocoder/edited-16-example-ave-ny-delaware-park-point.json' } },
    { match: matchers.flood, latencyMs, outcome: { status: 200, fixture: 'nfhl/sfha-public-land-barataria-preserve.json' } },
    { match: matchers.nri, latencyMs, outcome: { status: 200, fixture: 'nri/empty.json' } },
    { match: matchers.disasters, latencyMs, outcome: { status: 200, fixture: 'disasters/synthetic-empty.json' } },
    { match: matchers.nylsl, latencyMs, outcome: { status: 200, fixture: 'nylsl/edited-address-lead.json' } },
    { match: matchers.nylslMeta, latencyMs, outcome: { status: 200, fixture: 'nylsl/metadata.json' } },
    { match: matchers.water, latencyMs, outcome: { status: 200, fixture: 'water/none-open-water-gulf-of-mexico.json' } },
    { match: matchers.radon, latencyMs, outcome: { status: 200, fixture: 'radon/zone-1-public-land-delaware-park-buffalo.json' } },
    { match: matchers.claims, latencyMs, outcome: { status: 200, fixture: 'claims/zero.json' } },
  ];
}
