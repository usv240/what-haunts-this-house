// The two built-in samples (spec 02 requirement 2). Recorded replies only; no network.
import { createRecordsService, type LiveRecordsService, NOT_RECORDED, type ProgressEvent, realClock, type RecordsResponse, silentLogger } from '@what-haunts/records';
import claims70112a from '../../../fixtures/claims/70112-page-1.json';
import claims70112b from '../../../fixtures/claims/70112-page-2.json';
import erie from '../../../fixtures/disasters/erie-page-1.json';
import orleans from '../../../fixtures/disasters/orleans-page-1.json';
import geoNy from '../../../fixtures/geocoder/edited-16-example-ave-ny-delaware-park-point.json';
import geoPerdido from '../../../fixtures/geocoder/perdido.json';
import floodNy from '../../../fixtures/nfhl/delaware-park-buffalo.json';
import floodPerdido from '../../../fixtures/nfhl/perdido.json';
import nriNy from '../../../fixtures/nri/buffalo-city-hall-tract.json';
import nriPerdido from '../../../fixtures/nri/perdido-tract.json';
import lead from '../../../fixtures/nylsl/edited-address-lead.json';
import nyMeta from '../../../fixtures/nylsl/metadata.json';
import radonNy from '../../../fixtures/radon/zone-1-public-land-delaware-park-buffalo.json';
import radonPerdido from '../../../fixtures/radon/orleans-perdido.json';
import waterNy from '../../../fixtures/water/delaware-park-buffalo.json';
import waterPerdido from '../../../fixtures/water/perdido.json';
import { fixtureHttp, markClaimsNotRecorded } from './clients.ts';
import { withClaims } from './view.ts';

type Route = readonly [(u: URL) => boolean, unknown];
const is = {
  geocoder: (u: URL) => u.hostname === 'geocoding.geo.census.gov',
  flood: (u: URL) => u.hostname === 'hazards.fema.gov',
  nri: (u: URL) => u.pathname.includes('National_Risk_Index'),
  disasters: (u: URL) => u.pathname.endsWith('/DisasterDeclarationsSummaries'),
  nylsl: (u: URL) => u.pathname === '/resource/j63k-4n92.json',
  nylslMeta: (u: URL) => u.pathname === '/api/views/j63k-4n92.json',
  water: (u: URL) => u.pathname.includes('Water_System_Boundaries'),
  radon: (u: URL) => u.hostname === 'geodata.epa.gov',
  claims: (u: URL) => u.pathname.endsWith('/NfipClaims'),
};
const skip = (n: number) => (u: URL) => (u.searchParams.get('$skip') ?? '0') === String(n);

export interface Sample {
  id: 'perdido' | 'example-ny';
  button: string;
  address: string;
  note: string;
  routes: Route[];
  claimsRecorded: boolean;
  /** 06:5.3: the delay of each route in the staged reveal, in ms, so the house wakes up offline in about 1.2 s. */
  stage: number[];
}

export const SAMPLES: readonly Sample[] = [
  {
    id: 'perdido',
    button: 'Sample: 1300 Perdido St, New Orleans',
    address: '1300 Perdido St, New Orleans, LA 70112',
    note: 'Sample: recorded replies for the test address 1300 Perdido St, New Orleans, LA 70112, recorded on Nov 20, 2026.',
    claimsRecorded: true,
    stage: [150, 250, 450, 650, 800, 950, 300, 300],
    routes: [
      [is.geocoder, geoPerdido],
      [is.flood, floodPerdido],
      [is.nri, nriPerdido],
      [is.disasters, orleans],
      [is.water, waterPerdido],
      [is.radon, radonPerdido],
      [(u) => is.claims(u) && skip(0)(u), claims70112a],
      [(u) => is.claims(u) && skip(1000)(u), claims70112b],
    ],
  },
  {
    id: 'example-ny',
    button: 'Sample: 16 Example Ave, New York (edited)',
    address: '16 Example Ave, Buffalo, NY 14202',
    note:
      'Sample: a New York example. The address 16 Example Ave and its inventory row are edited: the house number, street, ZIP code and dates in the row were replaced, so they point to no real home. The geocoder reply was recorded for Buffalo City Hall, a public building, with its house number, street and point replaced. The other replies were recorded at a point in Delaware Park, Buffalo, on Nov 20 and Dec 3, 2026.',
    claimsRecorded: false,
    stage: [150, 250, 450, 600, 900, 900, 750, 1000],
    routes: [
      [is.geocoder, geoNy],
      [is.flood, floodNy],
      [is.nri, nriNy],
      [is.disasters, erie],
      [is.nylsl, lead],
      [is.nylslMeta, nyMeta],
      [is.water, waterNy],
      [is.radon, radonNy],
    ],
  },
];

export interface SampleOptions {
  /** The progress callback of the lookup (06:5.1). */
  onProgress?: (e: ProgressEvent) => void;
  /** A delay for each route by its index. Absent: the recorded replies come back at once. */
  stageMs?: (i: number) => number;
}

/** The records service over a sample's recorded replies, so the page can ask a source again (06:5.2). */
export function sampleService(sample: Sample, currentYear?: number, stageMs?: (i: number) => number): LiveRecordsService {
  return createRecordsService({
    clock: realClock,
    http: fixtureHttp(sample.routes, stageMs ? { delayMs: stageMs, clock: realClock } : {}),
    logger: silentLogger,
    ...(currentYear === undefined ? {} : { currentYear }),
  });
}

/** The page's staged reveal for a sample (06:5.3). */
export const stagedMs = (sample: Sample) => (i: number): number => sample.stage[i] ?? 0;

export async function runSample(sample: Sample, currentYear?: number, options: SampleOptions = {}, svc: LiveRecordsService = sampleService(sample, currentYear, options.stageMs)): Promise<RecordsResponse> {
  const cb = options.onProgress;
  // A sample with no claims recording says so in its row, not as a failure (02:2.5).
  const onProgress =
    cb === undefined
      ? undefined
      : (e: ProgressEvent): void => cb(!sample.claimsRecorded && e.source === 'claims' && e.state !== 'asking' ? { source: 'claims', state: 'skipped', message: NOT_RECORDED } : e);
  const r = await svc.lookup(sample.address, onProgress ? { onProgress } : {});
  if (sample.claimsRecorded && r.state === 'bundle' && r.bundle.claims.state === 'pending' && r.bundle.place.zip5) {
    return { state: 'bundle', bundle: withClaims(r.bundle, await svc.claims(r.bundle.place.zip5)) };
  }
  return sample.claimsRecorded ? r : markClaimsNotRecorded(r);
}