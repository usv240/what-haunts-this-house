// Fixture recorder (spec 01, task 2.3). Calls the real public sources once and writes fixtures/<source>/<case>.json.
//   NY_PUBLIC_ADDRESS="<Buffalo City Hall>" node scripts/record-fixtures.ts
//
// Rules (design 15.2, data.md, testing.md):
// - Every response is held in memory first. Every New York inventory row and New York geocoder response is
//   edited with lib/ny-redact.ts and checked before anything is written. If a check fails, nothing is written
//   for that case and the recorder stops.
// - Inventory rows are picked by sl_category and locality, never by an address.
// - It never prints a row or a response. It prints the file name and a few checked values only.
// - A case whose file already exists is not called again. A failed call is retried at most once.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findAddresses } from './lib/address.ts';
import {
  DELAWARE_PARK_POINT,
  isRedactedNyGeocoder,
  isRedactedNyRow,
  NY_ADDRESS,
  NY_KEPT_FIELDS,
  nyRowFieldProblems,
  redactNyGeocoder,
  redactNyRow,
  type NyRow,
} from './lib/ny-redact.ts';
import { FIXTURES_DIR } from './check-fixture.ts';

const USER_AGENT = 'what-haunts-this-house fixture recorder (Kiroween 2026 entry; records test fixtures once; Apache-2.0)';

export interface Point {
  readonly lon: number;
  readonly lat: number;
}

/** Made-up points: open water or public land, never a building. Each is listed in fixtures/README.md. */
export const POINTS = {
  /** Open water in the Gulf of Mexico, far offshore. */
  openWaterGulf: { lon: -90.0, lat: 25.0 },
  /**
   * Swamp inside the Barataria Preserve of Jean Lafitte National Historical Park, Jefferson Parish,
   * Louisiana (National Park Service land, away from the visitor center and trails). It replaces two
   * earlier picks that did not give SFHA_TF "T" on Nov 19, 2026: the Bonnet Carre Spillway
   * (-90.435, 30.03), where layer 28 returned no feature, and open water on Lake Pontchartrain
   * (-90.08, 30.045), which returned one feature with SFHA_TF "F".
   */
  baratariaPreserve: { lon: -90.125, lat: 29.775 },
  /** The Delaware Park point, Buffalo, NY (the one point every New York fixture uses). */
  delawarePark: DELAWARE_PARK_POINT,
  /** Lawn in Bushnell Park, Hartford, CT. */
  bushnellPark: { lon: -72.6808, lat: 41.7652 },
} as const satisfies Record<string, Point>;

export const PERDIDO_ADDRESS = '1300 Perdido St, New Orleans, LA 70112';
export const NONSENSE_ADDRESS = 'QQQQ ZZZZ XXXX';
export const PERDIDO_TRACT = '22071013400';
export const NONEXISTENT_TRACT = '00000000000';
export const NO_CLAIMS_ZIP = '00001';

const HAZARDS = ['AVLN', 'CFLD', 'CWAV', 'DRGT', 'ERQK', 'HAIL', 'HWAV', 'HRCN', 'ISTM', 'LNDS', 'LTNG', 'IFLD', 'SWND', 'TRND', 'TSUN', 'VLCN', 'WFIR', 'WNTW'];
const NRI_FIELDS = ['NRI_VER', 'RISK_RATNG', ...HAZARDS.map((h) => `${h}_RISKR`)].join(',');
const NFHL_FIELDS = 'FLD_ZONE,ZONE_SUBTY,SFHA_TF,DFIRM_ID';
const WATER_FIELDS = 'PWSID,PWS_Name,Symbology_Field,Data_Provider_Type,Population_Served_Count,Detailed_Facility_Report';
const RADON_FIELDS = 'CountyFIPS,CountyName,StateName,RadonZone';
// Ask only for the fields the redaction keeps (data.md source 5, plus state and location).
const NYLSL_FIELDS = NY_KEPT_FIELDS.join(',');

/** Query string with every value percent-encoded (spaces as %20, not +). Keys such as $filter are kept as written. */
export function qs(params: Record<string, string | number>): string {
  return Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&');
}

export const urls = {
  geocoder: (address: string) =>
    'https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress?' +
    qs({ address, benchmark: 'Public_AR_Current', vintage: 'Current_Current', layers: 'Census Tracts,Counties', format: 'json' }),
  pointQuery: (base: string, p: Point, outFields: string) =>
    `${base}?` +
    qs({ geometry: `${p.lon},${p.lat}`, geometryType: 'esriGeometryPoint', inSR: 4326, spatialRel: 'esriSpatialRelIntersects', outFields, returnGeometry: 'false', f: 'json' }),
  nfhl: (p: Point, outFields: string = NFHL_FIELDS) =>
    urls.pointQuery('https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query', p, outFields),
  water: (p: Point) =>
    urls.pointQuery('https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0/query', p, WATER_FIELDS),
  radon: (p: Point) =>
    urls.pointQuery('https://geodata.epa.gov/arcgis/rest/services/ORD/ROE_Radon/MapServer/0/query', p, RADON_FIELDS),
  nri: (tract: string) =>
    'https://services.arcgis.com/XG15cJAlne2vxtgt/arcgis/rest/services/National_Risk_Index_Census_Tracts/FeatureServer/0/query?' +
    qs({ where: `TRACTFIPS='${tract}'`, outFields: NRI_FIELDS, returnGeometry: 'false', f: 'json' }),
  disasters: (state: string, county: string) =>
    'https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries?' +
    qs({
      $filter: `fipsStateCode eq '${state}' and fipsCountyCode eq '${county}'`,
      $select: 'disasterNumber,declarationType,incidentType,declarationTitle,declarationDate,incidentBeginDate',
      $orderby: 'declarationDate desc',
      $count: 'true',
      $top: 1000,
      $skip: 0,
    }),
  nylsl: (where: string) =>
    'https://health.data.ny.gov/resource/j63k-4n92.json?' + qs({ $select: NYLSL_FIELDS, $where: where, $order: ':id', $limit: 1 }),
  nylslMetadata: () => 'https://health.data.ny.gov/api/views/j63k-4n92.json',
  claims: (zip5: string, skip: number) =>
    'https://www.fema.gov/api/open/v3/NfipClaims?' +
    qs({ $filter: `reportedZipCode eq '${zip5}'`, $select: 'yearOfLoss', $top: 1000, $skip: skip, $count: 'true' }),
};

/** Inventory picks: by sl_category and locality only (and, for the street-level row, a street that starts with a letter). */
export const NYLSL_PICKS = {
  'nylsl/edited-address-lead.json': "sl_category='Lead' AND upper(locality)='BUFFALO' AND customer_sl_installation='0'",
  'nylsl/edited-street-level.json': "upper(locality)='MINEOLA' AND street_address >= 'A'",
  'nylsl/edited-unknown.json': "sl_category='Unknown' AND upper(locality)='BUFFALO'",
  'nylsl/edited-copper.json': "sl_category='copper' AND locality IS NOT NULL",
} as const;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const features = (b: unknown): Obj[] =>
  isObj(b) && Array.isArray(b.features) ? b.features.filter(isObj) : [];
const attrs = (b: unknown, i = 0): Obj => {
  const f = features(b)[i];
  return f && isObj(f.attributes) ? f.attributes : {};
};

class Stop extends Error {}

async function fetchJson(url: string, timeoutMs: number): Promise<{ status: number; body: unknown }> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' }, signal: AbortSignal.timeout(timeoutMs) });
      const text = await res.text();
      let body: unknown;
      try {
        body = JSON.parse(text);
      } catch {
        throw new Stop(`HTTP ${res.status}, body is not JSON`);
      }
      return { status: res.status, body };
    } catch (err) {
      if (err instanceof Stop || attempt >= 2) throw err instanceof Stop ? err : new Stop(`call failed twice (${(err as Error).name})`);
      // One retry only (data.md).
    }
  }
}

function write(file: string, body: unknown): void {
  const full = join(FIXTURES_DIR, file);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, JSON.stringify(body, null, 2) + '\n', 'utf8');
}

function read(file: string): unknown {
  return JSON.parse(readFileSync(join(FIXTURES_DIR, file), 'utf8'));
}

const recorded = (file: string): boolean => existsSync(join(FIXTURES_DIR, file));

function say(line: string): void {
  process.stdout.write(line + '\n');
}

/** Words longer than 2 characters in the original street that are not elsewhere in the original record. */
function leakWords(original: string, rest: string): string[] {
  const restUpper = rest.toUpperCase();
  // The placeholder's own words (EXAMPLE, AVE) are put there by the edit, so they are not a leak.
  const placeholder = new Set(NY_ADDRESS.split(' '));
  return [...new Set(original.toUpperCase().split(/[^A-Z0-9]+/))]
    .filter((w) => w.length > 2 && !placeholder.has(w) && !restUpper.includes(w));
}

/** Extra check after redaction: none of the original street words and none of the original coordinates remain. */
function holdsNothingOf(edited: unknown, words: string[], coords: number[]): boolean {
  const text = JSON.stringify(edited).toUpperCase();
  if (words.some((w) => new RegExp(`\\b${w}\\b`).test(text))) return false;
  return coords.every((c) => !text.includes(String(c)));
}

/** US-looking coordinate numbers other than the Delaware Park point (the same rule as lib/ny-redact.ts). */
function coordinateLike(text: string): boolean {
  for (const m of text.matchAll(/-?\d{1,3}\.\d{2,}/g)) {
    const v = Number(m[0]);
    if (((v >= 17 && v <= 72) || (v >= -180 && v <= -64)) && v !== DELAWARE_PARK_POINT.lat && v !== DELAWARE_PARK_POINT.lon) return true;
  }
  return false;
}

/** Why an edited row fails, by field name and kind of problem only. Never a value. */
function rowProblems(edited: NyRow, words: string[], coords: number[]): string[] {
  const out: string[] = [...nyRowFieldProblems(edited)];
  const loc = edited.location;
  if ('location' in edited && !(isObj(loc) && Array.isArray(loc.coordinates) && loc.coordinates.length === 2)) {
    out.push(`location has keys [${isObj(loc) ? Object.keys(loc).join(', ') : typeof loc}]`);
  }
  for (const [key, value] of Object.entries(edited)) {
    const text = JSON.stringify(value);
    if (findAddresses(text).length > 0) out.push(`${key} holds address-like text`);
    if (coordinateLike(text)) out.push(`${key} holds a coordinate-like number`);
    if (!holdsNothingOf(value, words, coords)) out.push(`${key} holds a word or number from the original street or point`);
  }
  return out;
}

function redactRowChecked(file: string, row: NyRow): NyRow {
  const street = typeof row.street_address === 'string' ? row.street_address : '';
  const { street_address: _s, location, ...others } = row;
  const words = leakWords(street, JSON.stringify(others));
  const loc = isObj(location) && Array.isArray(location.coordinates) ? location.coordinates.filter((n): n is number => typeof n === 'number') : [];
  const edited = redactNyRow(row);
  if (!isRedactedNyRow(edited) || !holdsNothingOf(edited, words, loc) || findAddresses(JSON.stringify(edited)).length > 0) {
    const why = rowProblems(edited, words, loc);
    throw new Stop(`${file}: the edited row did not pass the New York check (${why.join('; ') || 'shape'}). Nothing was written for it.`);
  }
  return edited;
}

function redactGeocoderChecked(file: string, body: unknown): unknown {
  const result = isObj(body) && isObj(body.result) ? body.result : {};
  const matches = Array.isArray(result.addressMatches) ? result.addressMatches.filter(isObj) : [];
  if (matches.length === 0) throw new Stop(`${file}: the geocoder found no match. Nothing was written for it.`);
  const words: string[] = [];
  const coords: number[] = [];
  for (const m of matches) {
    const c = isObj(m.addressComponents) ? m.addressComponents : {};
    const street = ['preDirection', 'preType', 'streetName', 'suffixType', 'suffixDirection'].map((k) => String(c[k] ?? '')).join(' ');
    const housePart = typeof m.matchedAddress === 'string' ? m.matchedAddress.split(',')[0] ?? '' : '';
    const rest = JSON.stringify({ g: m.geographies, city: c.city, state: c.state, zip: c.zip });
    words.push(...leakWords(`${street} ${housePart}`, rest));
    if (isObj(m.coordinates)) for (const v of [m.coordinates.x, m.coordinates.y]) if (typeof v === 'number') coords.push(v);
  }
  const edited = redactNyGeocoder(body);
  const withoutGeographies = JSON.parse(JSON.stringify(edited, (k, v) => (k === 'geographies' ? undefined : v)));
  if (!isRedactedNyGeocoder(edited) || !holdsNothingOf(withoutGeographies, words, coords)) {
    throw new Stop(`${file}: the edited geocoder response did not pass the New York check. Nothing was written for it.`);
  }
  return edited;
}

function arcgisOk(file: string, body: unknown): void {
  if (isObj(body) && 'error' in body) throw new Stop(`${file}: the service returned an error body. Nothing was written for it.`);
}

/** Runs one case: skips it if already recorded, else calls, checks and writes. Returns the body written. */
async function record(
  file: string,
  url: string,
  check: (body: unknown, status: number) => string,
  opts: { timeoutMs?: number; transform?: (body: unknown) => unknown } = {},
): Promise<unknown> {
  if (recorded(file)) {
    say(`${file}: already recorded, not called again`);
    return read(file);
  }
  const { status, body } = await fetchJson(url, opts.timeoutMs ?? 30_000);
  const out = opts.transform ? opts.transform(body) : body;
  const note = check(out, status);
  write(file, out);
  say(`${file}: HTTP ${status}, ${note}`);
  return out;
}

function expect(file: string, ok: boolean, what: string): void {
  if (!ok) throw new Stop(`${file}: expected ${what}. Nothing was written for it.`);
}

export async function main(nyPublicAddress: string | undefined): Promise<number> {
  try {
    // 1. Census geocoder.
    const perdidoGeo = await record('geocoder/perdido.json', urls.geocoder(PERDIDO_ADDRESS), (b) => {
      const m = (isObj(b) && isObj(b.result) && Array.isArray(b.result.addressMatches) ? b.result.addressMatches : [])[0];
      const g = isObj(m) && isObj(m.geographies) ? m.geographies : {};
      const tract = (Array.isArray(g['Census Tracts']) ? g['Census Tracts'][0] : undefined) as Obj | undefined;
      const county = (Array.isArray(g['Counties']) ? g['Counties'][0] : undefined) as Obj | undefined;
      expect('geocoder/perdido.json', tract?.GEOID === PERDIDO_TRACT && county?.NAME === 'Orleans Parish', 'tract 22071013400 and county "Orleans Parish"');
      return `GEOID ${String(tract?.GEOID)}, county "${String(county?.NAME)}"`;
    });
    const m0 = (perdidoGeo as { result: { addressMatches: { coordinates: { x: number; y: number } }[] } }).result.addressMatches[0];
    if (!m0) throw new Stop('geocoder/perdido.json: no match');
    const perdido: Point = { lon: m0.coordinates.x, lat: m0.coordinates.y };

    await record('geocoder/no-match.json', urls.geocoder(NONSENSE_ADDRESS), (b) => {
      const n = isObj(b) && isObj(b.result) && Array.isArray(b.result.addressMatches) ? b.result.addressMatches.length : -1;
      expect('geocoder/no-match.json', n === 0, 'no address match');
      return 'addressMatches 0';
    });

    const nyGeoFile = 'geocoder/edited-16-example-ave-ny-delaware-park-point.json';
    if (!recorded(nyGeoFile) && !nyPublicAddress) throw new Stop(`${nyGeoFile}: set NY_PUBLIC_ADDRESS to the Buffalo City Hall address`);
    await record(nyGeoFile, urls.geocoder(nyPublicAddress ?? ''), (b) => {
      const m = (b as { result: { addressMatches: Obj[] } }).result.addressMatches[0] ?? {};
      const g = isObj(m.geographies) ? m.geographies : {};
      const tract = (Array.isArray(g['Census Tracts']) ? g['Census Tracts'][0] : {}) as Obj;
      const county = (Array.isArray(g['Counties']) ? g['Counties'][0] : {}) as Obj;
      expect(nyGeoFile, tract.STATE === '36', 'a New York match');
      return `edited and checked; state ${String(tract.STATE)}, county "${String(county.NAME)}"`;
    }, { transform: (b) => redactGeocoderChecked(nyGeoFile, b) });

    // 2. FEMA NFHL layer 28.
    await record('nfhl/perdido.json', urls.nfhl(perdido), (b) => {
      arcgisOk('nfhl/perdido.json', b);
      const a = attrs(b);
      expect('nfhl/perdido.json', features(b).length === 1 && a.SFHA_TF === 'F', 'one feature with SFHA_TF "F"');
      return `FLD_ZONE ${String(a.FLD_ZONE)}, SFHA_TF ${String(a.SFHA_TF)}, DFIRM_ID ${String(a.DFIRM_ID)}`;
    });
    await record('nfhl/eff-date-error.json', urls.nfhl(perdido, `${NFHL_FIELDS},EFF_DATE`), (b, status) => {
      const e = isObj(b) && isObj(b.error) ? b.error : undefined;
      expect('nfhl/eff-date-error.json', status === 200 && e !== undefined, 'HTTP 200 with an error body');
      return `error code ${String(e?.code)}, "${String(e?.message)}"`;
    });
    await record('nfhl/empty-open-water-gulf-of-mexico.json', urls.nfhl(POINTS.openWaterGulf), (b) => {
      arcgisOk('nfhl/empty-open-water-gulf-of-mexico.json', b);
      expect('nfhl/empty-open-water-gulf-of-mexico.json', features(b).length === 0, 'no feature');
      return 'features 0';
    });
    await record('nfhl/sfha-public-land-barataria-preserve.json', urls.nfhl(POINTS.baratariaPreserve), (b) => {
      arcgisOk('nfhl/sfha-public-land-barataria-preserve.json', b);
      const a = attrs(b);
      expect('nfhl/sfha-public-land-barataria-preserve.json', a.SFHA_TF === 'T', `SFHA_TF "T" (got ${String(a.SFHA_TF)}, ${features(b).length} feature(s))`);
      return `features ${features(b).length}, FLD_ZONE ${String(a.FLD_ZONE)}, SFHA_TF ${String(a.SFHA_TF)}, DFIRM_ID ${String(a.DFIRM_ID)}`;
    });

    // 3. National Risk Index.
    await record('nri/perdido-tract.json', urls.nri(PERDIDO_TRACT), (b) => {
      arcgisOk('nri/perdido-tract.json', b);
      const a = attrs(b);
      expect('nri/perdido-tract.json', features(b).length === 1, 'one feature');
      return `NRI_VER "${String(a.NRI_VER)}", RISK_RATNG "${String(a.RISK_RATNG)}", HRCN_RISKR "${String(a.HRCN_RISKR)}"`;
    });
    await record('nri/empty.json', urls.nri(NONEXISTENT_TRACT), (b) => {
      arcgisOk('nri/empty.json', b);
      expect('nri/empty.json', features(b).length === 0, 'no feature');
      return 'features 0';
    });

    // 4. Disaster declarations, then the synthetic empty case built from the recorded metadata.
    const disasters = await record('disasters/orleans-page-1.json', urls.disasters('22', '071'), (b) => {
      const rows = isObj(b) && Array.isArray(b.DisasterDeclarationsSummaries) ? b.DisasterDeclarationsSummaries : [];
      const count = isObj(b) && isObj(b.metadata) ? b.metadata.count : undefined;
      const distinct = new Set(rows.map((r) => (isObj(r) ? r.disasterNumber : undefined))).size;
      const first = isObj(rows[0]) ? rows[0] : {};
      return `rows ${rows.length}, metadata.count ${String(count)}, distinct disasters ${distinct}, latest ${String(first.disasterNumber)} "${String(first.declarationTitle)}" ${String(first.declarationDate)}`;
    });
    if (!recorded('disasters/synthetic-empty.json')) {
      const meta = isObj(disasters) && isObj(disasters.metadata) ? disasters.metadata : {};
      write('disasters/synthetic-empty.json', {
        _fixture: 'synthetic: the recorded Orleans Parish metadata with count 0 and no rows',
        metadata: { ...meta, count: 0 },
        DisasterDeclarationsSummaries: [],
      });
      say('disasters/synthetic-empty.json: synthetic, metadata.count 0');
    }

    // 5. New York inventory: rows picked by sl_category and locality, edited in memory before writing.
    for (const [file, where] of Object.entries(NYLSL_PICKS)) {
      await record(file, urls.nylsl(where), (b) => {
        const rows = b as NyRow[];
        const r = rows[0] ?? {};
        return `1 row, edited and checked; sl_category "${String(r.sl_category)}", street "${String(r.street_address)}", customer_sl_installation "${String(r.customer_sl_installation)}", has location ${'location' in r}`;
      }, {
        transform: (b) => {
          if (!Array.isArray(b) || b.length !== 1 || !isObj(b[0])) throw new Stop(`${file}: expected exactly one row. Nothing was written for it.`);
          return [redactRowChecked(file, b[0])];
        },
      });
    }
    await record('nylsl/metadata.json', urls.nylslMetadata(), (b) => {
      const o = b as Obj;
      expect('nylsl/metadata.json', typeof o.name === 'string' && typeof o.rowsUpdatedAt === 'number', 'name and rowsUpdatedAt');
      return `name "${String(o.name)}", rowsUpdatedAt ${new Date(Number(o.rowsUpdatedAt) * 1000).toISOString()}`;
    }, { transform: (b) => ({ name: isObj(b) ? b.name : undefined, rowsUpdatedAt: isObj(b) ? b.rowsUpdatedAt : undefined }) });

    // 6. EPA water system boundaries. The second point is held in memory only, for the synthetic overlap.
    const waterPerdido = await record('water/perdido.json', urls.water(perdido), (b) => {
      arcgisOk('water/perdido.json', b);
      const a = attrs(b);
      expect('water/perdido.json', features(b).length === 1 && a.PWSID === 'LA1071009', 'one feature, LA1071009');
      return `features 1, PWSID ${String(a.PWSID)}, "${String(a.PWS_Name)}", ${String(a.Symbology_Field)}`;
    });
    await record('water/none-open-water-gulf-of-mexico.json', urls.water(POINTS.openWaterGulf), (b) => {
      arcgisOk('water/none-open-water-gulf-of-mexico.json', b);
      expect('water/none-open-water-gulf-of-mexico.json', features(b).length === 0, 'no feature');
      return 'features 0';
    });
    if (!recorded('water/synthetic-overlap.json')) {
      const { body: second } = await fetchJson(urls.water(POINTS.bushnellPark), 30_000);
      arcgisOk('water/synthetic-overlap.json', second);
      const f1 = features(waterPerdido)[0];
      const f2 = features(second)[0];
      expect('water/synthetic-overlap.json', f1 !== undefined && f2 !== undefined, 'a feature at each point');
      write('water/synthetic-overlap.json', {
        ...(waterPerdido as Obj),
        _fixture: 'synthetic: the recorded Perdido St feature and the recorded Bushnell Park feature joined into one response',
        features: [f1, f2],
      });
      say(`water/synthetic-overlap.json: synthetic, features 2 (${String(attrs(waterPerdido).PWSID)} and ${String(attrs(second).PWSID)})`);
    }

    // 7. EPA radon zones, by point.
    await record('radon/orleans-perdido.json', urls.radon(perdido), (b) => {
      arcgisOk('radon/orleans-perdido.json', b);
      const a = attrs(b);
      expect('radon/orleans-perdido.json', String(a.RadonZone) === '3', 'zone 3');
      return `CountyFIPS "${String(a.CountyFIPS)}", CountyName "${String(a.CountyName)}", RadonZone ${String(a.RadonZone)}`;
    });
    await record('radon/zone-1-public-land-delaware-park-buffalo.json', urls.radon(POINTS.delawarePark), (b) => {
      arcgisOk('radon/zone-1-public-land-delaware-park-buffalo.json', b);
      const a = attrs(b);
      expect('radon/zone-1-public-land-delaware-park-buffalo.json', String(a.RadonZone) === '1' && a.CountyName === 'Erie', 'Erie, zone 1');
      return `CountyFIPS "${String(a.CountyFIPS)}", CountyName "${String(a.CountyName)}", RadonZone ${String(a.RadonZone)}`;
    });
    await record('radon/leading-zero-public-land-bushnell-park-hartford.json', urls.radon(POINTS.bushnellPark), (b) => {
      arcgisOk('radon/leading-zero-public-land-bushnell-park-hartford.json', b);
      const a = attrs(b);
      expect('radon/leading-zero-public-land-bushnell-park-hartford.json', a.CountyFIPS === '9003' && String(a.RadonZone) === '3', 'CountyFIPS "9003", zone 3');
      return `CountyFIPS "${String(a.CountyFIPS)}", CountyName "${String(a.CountyName)}", RadonZone ${String(a.RadonZone)}`;
    });

    // 8. NFIP claims by ZIP.
    const claimsNote = (file: string) => (b: unknown) => {
      const rows = isObj(b) && Array.isArray(b.FimaNfipClaims) ? b.FimaNfipClaims : isObj(b) && Array.isArray(b.NfipClaims) ? b.NfipClaims : [];
      const count = isObj(b) && isObj(b.metadata) ? b.metadata.count : undefined;
      expect(file, typeof count === 'number', 'metadata.count');
      return `rows ${rows.length}, metadata.count ${String(count)}`;
    };
    await record('claims/70112-page-1.json', urls.claims('70112', 0), claimsNote('claims/70112-page-1.json'), { timeoutMs: 120_000 });
    await record('claims/70112-page-2.json', urls.claims('70112', 1000), claimsNote('claims/70112-page-2.json'), { timeoutMs: 120_000 });
    await record('claims/zero.json', urls.claims(NO_CLAIMS_ZIP, 0), (b) => {
      const count = isObj(b) && isObj(b.metadata) ? b.metadata.count : undefined;
      expect('claims/zero.json', count === 0, `metadata.count 0 (got ${String(count)})`);
      return 'metadata.count 0';
    }, { timeoutMs: 120_000 });

    say('all cases recorded');
    return 0;
  } catch (err) {
    process.stderr.write(`stopped: ${err instanceof Stop ? err.message : `unexpected ${(err as Error).name}`}\n`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.env.NY_PUBLIC_ADDRESS);
}
