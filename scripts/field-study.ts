// Spec 06 task 3: the field study (requirement 1, design section 9).
// The app's own records service, run on public buildings picked from OpenStreetMap, published as counts and rates only.
//
//   node scripts/field-study.ts          run it, write docs/field-study.md, delete .cache/field-study/
//   node scripts/field-study.ts --keep   the same, but keep the raw Overpass replies in .cache/field-study/
//
// Nothing here writes, logs or prints a building's name, address, coordinates, OSM id, tract id or a sampled page's URL
// (06:1.3, P06.1). The raw Overpass replies hold them, so they stay in the gitignored raw folder and are deleted at the end.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type ClaimsFacts,
  type Clock,
  createRecordsService,
  fetchHttpClient,
  type HttpClient,
  type LogEvent,
  MemoryCache,
  realClock,
  type RecordBundle,
} from '../packages/records/src/index.ts';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const RAW_DIR = join(ROOT, '.cache', 'field-study');
export const REPORT = join(ROOT, 'docs', 'field-study.md');
export const RERUN_COMMAND = 'node scripts/field-study.ts';
export const USER_AGENT = 'what-haunts-this-house field study (Kiroween 2026; https://github.com/usv240/what-haunts-this-house)';
/** One request per second to any one host (06:1.4). */
export const HOST_GAP_MS = 1_000;

/** The usage policy pages read before the run (06:1.4). */
export const OVERPASS_POLICY = 'https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances';
export const CENSUS_GEOCODER_DOCS =
  'https://www.census.gov/programs-surveys/geography/technical-documentation/complete-technical-documentation/census-geocoder.html';
export const CENSUS_API_TERMS = 'https://www.census.gov/data/developers/about/terms-of-service.html';
/**
 * The keyless instances on the policy page, in the order tried: the main instance, then the others whose policy
 * lets any project use them. Each line is the policy as the page gave it on the run date, paraphrased.
 */
export const OVERPASS_INSTANCES = [
  {
    url: 'https://overpass-api.de/api/interpreter',
    policy: 'the main instance, operated by FOSSGIS: one-off manual queries are allowed, and use by websites and apps that only read OSM data is discouraged',
  },
  { url: 'https://overpass.private.coffee/api/interpreter', policy: 'Private.coffee: free to use in any project, no rate limit, notice asked for large projects' },
  { url: 'https://maps.vk.com/osm/tools/overpass/api/interpreter', policy: 'VK Maps: free to use in any project, no request limits at present' },
  {
    url: 'https://ovp.dresel.systems/api-na/interpreter',
    policy: 'dresel.systems, North America extract: free, no key, at most 4 parallel queries per address, a User-Agent that names the app asked for',
  },
] as const;

export const AMENITIES = ['townhall', 'courthouse', 'library'] as const;

/**
 * The areas of the covered systems (design section 2): New York State for the address-level inventory, and the seven
 * cities whose water systems publish nearby counts. Each area is the OSM administrative boundary with this Wikidata id
 * (for Washington, DC, the place boundary, because the District's Wikidata id sits on a boundary=place relation in OSM);
 * the script checks the boundary's name before it uses it.
 */
export const AREAS = [
  { name: 'New York State', wikidata: 'Q1384', osmName: 'New York', state: 'NY', target: 15 },
  { name: 'Philadelphia', wikidata: 'Q1345', osmName: 'Philadelphia', state: 'PA', target: 5 },
  { name: 'San Antonio', wikidata: 'Q975', osmName: 'San Antonio', state: 'TX', target: 5 },
  { name: 'Dallas', wikidata: 'Q16557', osmName: 'Dallas', state: 'TX', target: 5 },
  { name: 'Denver', wikidata: 'Q16554', osmName: 'Denver', state: 'CO', target: 5 },
  { name: 'Detroit', wikidata: 'Q12439', osmName: 'Detroit', state: 'MI', target: 5 },
  { name: 'Washington, DC', wikidata: 'Q61', osmName: 'Washington', state: 'DC', target: 5, boundary: 'place' },
  { name: 'Pittsburgh', wikidata: 'Q1342', osmName: 'Pittsburgh', state: 'PA', target: 5 },
] as const;

export const STUDY_SOURCES = ['flood', 'nri', 'disasters', 'nylsl', 'water', 'nearby', 'radon', 'claims'] as const;
export type StudySource = (typeof STUDY_SOURCES)[number];

export const STUDY_LABELS: Readonly<Record<StudySource, string>> = {
  flood: 'FEMA flood map',
  nri: 'FEMA National Risk Index',
  disasters: 'FEMA disaster declarations',
  nylsl: 'New York lead service line inventory',
  water: 'EPA community water system boundaries',
  nearby: 'Lead service line counts within 250 meters',
  radon: 'EPA radon zone map',
  claims: 'FEMA flood insurance claims (NFIP)',
};

/** "no-record" is an answer with nothing on file; "not-asked" is a lookup the geocoder did not place. */
export type SourceKind = 'answered' | 'no-record' | 'failed' | 'timed-out' | 'skipped' | 'not-asked';
export type GeocoderKind = 'matched' | 'no-match' | 'failed' | 'timed-out';

export interface SampledBuilding {
  area: string;
  osmType: string;
  osmId: number;
  tags: Readonly<Record<string, string>>;
  lat?: number;
  lon?: number;
}

export interface LookupResult {
  building: SampledBuilding;
  geocoder: GeocoderKind;
  sources: Readonly<Record<StudySource, SourceKind>>;
  /** Time from the call to the bundle, when a house was drawn. */
  houseMs: number | null;
  /** Rooms of the six with at least one record, when a house was drawn. */
  rooms: number | null;
}

export interface StudyMeta {
  /** Local date, YYYY-MM-DD. */
  runDate: string;
  durationMs: number;
  /** The Overpass instances that answered, in the order first used. */
  overpassInstances: string[];
  /** Qualifying candidates by area name. */
  candidates: Readonly<Record<string, number>>;
  /** Buildings sampled by area name. */
  sampled: Readonly<Record<string, number>>;
}

/** Counts only. Nothing in here comes from a building except the name of its area. */
export interface Aggregate {
  meta: StudyMeta;
  total: number;
  areas: Array<{ name: string; target: number; candidates: number; sampled: number; houses: number }>;
  geocoder: Record<GeocoderKind, number>;
  sources: Record<StudySource, Record<SourceKind, number>>;
  houseTimes: number[];
  roomsWithRecord: number;
  roomsOf: number;
}

// ---------------------------------------------------------------------------------------------------------------
// Pure steps, exported for scripts/field-study.test.ts.

export function parseArgs(argv: readonly string[]): { keep: boolean } {
  let keep = false;
  for (const a of argv) {
    if (a === '--keep') keep = true;
    else throw new Error(`Unknown option. Use: ${RERUN_COMMAND} [--keep]`);
  }
  return { keep };
}

/** A public building with a house number, a street and a city or postcode tag (06:1.1). Never a home. */
export function qualifies(tags: Readonly<Record<string, string>>): boolean {
  if (!(AMENITIES as readonly string[]).includes(tags.amenity ?? '')) return false;
  if (tags.building === 'house' || tags.building === 'residential' || tags.building === 'apartments') return false;
  const has = (k: string) => typeof tags[k] === 'string' && tags[k]!.trim() !== '';
  return has('addr:housenumber') && has('addr:street') && (has('addr:city') || has('addr:postcode'));
}

/** Sorted by element id (then type), then evenly spaced: index floor(i * n / k). No random seed. */
export function pickEvenly<T extends { type: string; id: number }>(elements: readonly T[], k: number): T[] {
  const sorted = [...elements].sort((a, b) => a.id - b.id || a.type.localeCompare(b.type));
  if (k <= 0) return [];
  if (k >= sorted.length) return sorted;
  return Array.from({ length: k }, (_, i) => sorted[Math.floor((i * sorted.length) / k)]!);
}

/** "<number> <street>, <city>, <state> <postcode>" from the address tags; the first house number of a list. */
export function addressLine(tags: Readonly<Record<string, string>>, areaState: string): string {
  const num = (tags['addr:housenumber'] ?? '').split(';')[0]!.trim();
  const street = (tags['addr:street'] ?? '').trim();
  const city = (tags['addr:city'] ?? '').trim();
  const state = (tags['addr:state'] ?? '').trim() || areaState;
  const post = (tags['addr:postcode'] ?? '').trim();
  return [`${num} ${street}`, city, [state, post].filter(Boolean).join(' ')].filter(Boolean).join(', ');
}

/** Nearest rank: the value at position ceil(p * n) of the sorted list. */
export function nearestRank(values: readonly number[], p: number): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.max(0, Math.ceil(p * s.length) - 1)]!;
}

/** Reserves one start slot per host, at least `gapMs` after the last one, and sleeps until it (06:1.4). */
export class HostThrottle {
  private readonly next = new Map<string, number>();
  private readonly clock: Pick<Clock, 'now' | 'sleep'>;
  private readonly gapMs: number;
  constructor(clock: Pick<Clock, 'now' | 'sleep'>, gapMs: number = HOST_GAP_MS) {
    this.clock = clock;
    this.gapMs = gapMs;
  }
  /** Resolves at the reserved slot and returns it. */
  async wait(url: string, signal?: AbortSignal): Promise<number> {
    const host = new URL(url).host;
    const now = this.clock.now();
    const slot = Math.max(now, this.next.get(host) ?? -Infinity);
    this.next.set(host, slot + this.gapMs);
    await this.clock.sleep(slot - now, signal);
    return slot;
  }
}

export function throttledHttp(inner: HttpClient, throttle: HostThrottle): HttpClient {
  return {
    async get(url, init) {
      await throttle.wait(url, init.signal);
      return inner.get(url, init);
    },
  };
}

const emptyKinds = (): Record<SourceKind, number> => ({ answered: 0, 'no-record': 0, failed: 0, 'timed-out': 0, skipped: 0, 'not-asked': 0 });

export function aggregate(meta: StudyMeta, lookups: readonly LookupResult[]): Aggregate {
  const geocoder: Record<GeocoderKind, number> = { matched: 0, 'no-match': 0, failed: 0, 'timed-out': 0 };
  const sources = Object.fromEntries(STUDY_SOURCES.map((s) => [s, emptyKinds()])) as Record<StudySource, Record<SourceKind, number>>;
  const houseTimes: number[] = [];
  let roomsWithRecord = 0;
  let roomsOf = 0;
  for (const l of lookups) {
    geocoder[l.geocoder]++;
    for (const s of STUDY_SOURCES) sources[s][l.sources[s]]++;
    if (l.houseMs !== null) houseTimes.push(l.houseMs);
    if (l.rooms !== null) {
      roomsWithRecord += l.rooms;
      roomsOf += 6;
    }
  }
  const areas = AREAS.map((a) => ({
    name: a.name,
    target: a.target,
    candidates: meta.candidates[a.name] ?? 0,
    sampled: meta.sampled[a.name] ?? 0,
    houses: lookups.filter((l) => l.building.area === a.name && l.houseMs !== null).length,
  }));
  return { meta, total: lookups.length, areas, geocoder, sources, houseTimes, roomsWithRecord, roomsOf };
}

const rate = (n: number, of: number): string => (of === 0 ? `${n} of 0 (not computed)` : `${n} of ${of} (${Math.round((100 * n) / of)} percent)`);
const secs = (ms: number | null): string => (ms === null ? 'not computed' : `${(ms / 1000).toFixed(1)} s`);
const minutes = (ms: number): string => `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`;

/** The published result, built from the aggregate only (06:1.5, 06:1.6, P06.1). */
export function formatReport(a: Aggregate): string {
  const n = a.total;
  const houses = a.houseTimes.length;
  const noHouse = n - houses;
  const geoUnknown = a.geocoder.failed + a.geocoder['timed-out'];
  const L: string[] = [];
  L.push('# Field study: the records service on public buildings', '');
  L.push(
    `Run date: ${a.meta.runDate} (local date of the machine that ran it). The run took ${minutes(a.meta.durationMs)}. ` +
      `It looked up ${n} public buildings. This file holds counts, rates, durations, source names and area names only. ` +
      'It names no building, address, coordinates or page.',
    '',
  );

  L.push('## Method', '');
  L.push(
    `- Sample source: the OpenStreetMap Overpass API, keyless, instance used: ${a.meta.overpassInstances.join(' and ')}. One query per area for ` +
      '`amenity=townhall`, `amenity=courthouse` and `amenity=library` with `addr:housenumber` and `addr:street`. ' +
      'A candidate also needs `addr:city` or `addr:postcode`, and is dropped if its `building` tag is house, residential or apartments.',
    '- Areas: New York State (15 buildings) and the seven cities whose water systems publish nearby counts (5 each), 50 in all. ' +
      'Each area is the OSM administrative boundary with a fixed Wikidata id (for Washington, DC, the place boundary that carries ' +
      "the District's Wikidata id); the script checks the boundary name before use.",
    '- Selection: candidates sorted by OSM element id, then evenly spaced, taking index floor(i times n divided by k). ' +
      'There is no random seed: the rule is deterministic, so a rerun on the same OSM data picks the same buildings.',
    '- Lookup: one address line from the address tags, then the app\'s own `createRecordsService` from packages/records, ' +
      'one lookup at a time, with a fresh in-memory cache for each lookup, so no lookup reuses another\'s answer.',
    `- HTTP: Node fetch with the User-Agent "${USER_AGENT}", behind a throttle of at most one request per second to any one host. ` +
      'The throttle counts against each source\'s 5 second timeout and the 9 second budget, so it can only make the app look slower.',
    '- Time to the house: from the call to `lookup` until the bundle is returned, the moment the page can draw the house. ' +
      'The NFIP claims source has its own 10 second budget and does not hold back the house; the script waits for it afterwards to record its result.',
    '- Rooms: the six rooms of the drawn house (roof, attic, walls, ground floor, basement, yard), from the page\'s own view model ' +
      '(`viewModel` in packages/web/src/view.ts). A room counts when it shows at least one ghost, quiet room or count, or, for the basement, ' +
      'an answered count of service lines within 250 meters.',
    '- Source kinds come from the service\'s own log events and the bundle\'s checked list: answered, answered with no record, ' +
      'failed (an error or a body with an error), timed out, skipped (the source does not apply), and not asked.',
    '',
  );

  L.push('## Sample by area', '');
  L.push('| Area | Target | Qualifying candidates | Sampled | Houses drawn |', '|---|---|---|---|---|');
  for (const r of a.areas) L.push(`| ${r.name} | ${r.target} | ${r.candidates} | ${r.sampled} | ${r.houses} |`);
  const sum = (f: (r: Aggregate['areas'][number]) => number) => a.areas.reduce((s, r) => s + f(r), 0);
  L.push(`| All | ${sum((r) => r.target)} | ${sum((r) => r.candidates)} | ${sum((r) => r.sampled)} | ${sum((r) => r.houses)} |`, '');

  L.push('## Results', '');
  L.push(
    '"Cannot tell" counts the lookups where the measure cannot be decided: for the time and the rooms, a lookup that drew no house; ' +
      'for the geocoder, a lookup where the geocoder failed or timed out, so it is not known whether it would have matched.',
    '',
  );
  L.push('| Measure | Value | Cannot tell |', '|---|---|---|');
  L.push(`| Houses drawn | ${rate(houses, n)} | ${rate(0, n)} |`);
  L.push(`| Geocoder could not match the address | ${rate(a.geocoder['no-match'], n)} | ${rate(geoUnknown, n)} |`);
  L.push(`| Geocoder failed or timed out | ${rate(geoUnknown, n)} | ${rate(0, n)} |`);
  L.push(`| Median time to the house | ${secs(nearestRank(a.houseTimes, 0.5))} | ${rate(noHouse, n)} |`);
  L.push(`| 90th percentile time to the house | ${secs(nearestRank(a.houseTimes, 0.9))} | ${rate(noHouse, n)} |`);
  L.push(`| Rooms with at least one record | ${rate(a.roomsWithRecord, a.roomsOf)} | ${rate(noHouse, n)} |`);
  L.push('', 'Times use the nearest-rank method over the lookups that drew a house.', '');

  L.push('## Each record source', '');
  L.push(
    'Counts are lookups. "Answered rate" is answered plus answered with no record, over all lookups. "Not asked" is a lookup the ' +
      'geocoder did not place, and it is the "cannot tell" share. Skipped means the source does not apply: the New York inventory ' +
      'outside New York State; the nearby counts when the likely water system is not one of the seven covered systems or the water ' +
      'system map did not answer; the NFIP claims when the matched address has no ZIP code.',
    '',
  );
  L.push(
    '| Source | Answered | Answered, no record | Failed | Timed out | Skipped | Not asked | Answered rate | Cannot tell |',
    '|---|---|---|---|---|---|---|---|---|',
  );
  for (const s of STUDY_SOURCES) {
    const k = a.sources[s];
    L.push(
      `| ${STUDY_LABELS[s]} | ${k.answered} | ${k['no-record']} | ${k.failed} | ${k['timed-out']} | ${k.skipped} | ${k['not-asked']} | ` +
        `${rate(k.answered + k['no-record'], n)} | ${rate(k['not-asked'], n)} |`,
    );
  }
  L.push('');

  L.push('## Usage policies', '');
  L.push(
    `- Overpass API: the public instances list (${OVERPASS_POLICY}), read on the run date, gives each instance's policy. ` +
      'The script tries the main instance, retries it once after 30 s, then tries the other keyless instances the page lists as ' +
      'open to any project, in this order, and keeps the first that answers:',
  );
  for (const i of OVERPASS_INSTANCES) L.push(`  - ${i.url}: ${i.policy}.`);
  L.push(
    '  - This study is a one-off run of eight queries, one per area, at most one per second to a host, with a descriptive User-Agent.',
    `- Census geocoder: the documentation (${CENSUS_GEOCODER_DOCS}) describes single address lookups and batches of up to 10,000 ` +
      `addresses through its API. The Census Bureau API terms of service (${CENSUS_API_TERMS}) ask users not to use the data to ` +
      'identify any person, household, business or other entity, and reserve the right to limit calls. This study sends one ' +
      'address at a time, at most one request per second, and publishes no address or match.',
    '- The other record sources are the public sources in .kiro/steering/data.md, called the same way the app calls them.',
    '',
  );

  L.push('## Scope and what each measure teaches', '');
  L.push(
    '- This is a held-out evaluation: the 50 buildings are picked by a fixed rule from OpenStreetMap, and none of them is in any test or fixture.',
    '- The sample is public buildings tagged in OpenStreetMap (town halls, courthouses and libraries), chosen in place of homes. Their addresses, ' +
      'flood zones and tracts can differ from those of the homes a visitor types.',
    '- The areas are the covered systems\' cities and New York State. Next: a national sample.',
    '- OSM address tags can be incomplete or written in a form the Census geocoder does not match. A no-match counts against the app here.',
    '- The throttle slows calls to a host that two sources share, so times here can be longer than a visitor sees.',
    '- This is one run, on one day. Source outages and slow answers on that day show in the counts.',
    '- A city boundary differs from a water system\'s service area, so a building in a covered city can sit outside its covered system.',
    '',
  );

  L.push('## Rerun', '');
  L.push(`\`${RERUN_COMMAND}\` (or \`npm run field-study\`). Add \`--keep\` to keep the raw Overpass replies in \`.cache/field-study/\`. ` +
    'Without it, the folder is deleted when the run ends.', '');
  return L.join('\n');
}

// ---------------------------------------------------------------------------------------------------------------
// The run.

type ViewFn = (b: RecordBundle) => { byRoom: Record<string, { ghosts: unknown[]; quiet: unknown[]; counted?: unknown[] }> };

/** The page's view model. Imported by a path the type checker does not follow, because its imports reach .tsx files. */
async function loadViewModel(): Promise<ViewFn> {
  const path = new URL('../packages/web/src/view.ts', import.meta.url).href;
  const m = (await import(path)) as { viewModel?: ViewFn };
  if (typeof m.viewModel !== 'function') throw new Error('The view model did not load.');
  return m.viewModel;
}

interface OverpassElement {
  type: string;
  id: number;
  tags?: Record<string, string>;
}

function overpassQuery(wikidata: string, boundary: string): string {
  return [
    '[out:json][timeout:180];',
    `area["wikidata"="${wikidata}"]["boundary"="${boundary}"]->.a;`,
    '.a out tags;',
    `nwr["amenity"~"^(${AMENITIES.join('|')})$"]["addr:housenumber"]["addr:street"](area.a);`,
    'out tags;',
  ].join('\n');
}

async function overpassOnce(instance: string, query: string, throttle: HostThrottle): Promise<OverpassElement[]> {
  await throttle.wait(instance);
  const res = await fetch(instance, {
    method: 'POST',
    headers: { 'User-Agent': USER_AGENT, 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: `data=${encodeURIComponent(query)}`,
    signal: AbortSignal.timeout(200_000),
  });
  if (!res.ok) throw new Error(`Overpass answered HTTP ${res.status}.`);
  let json: { elements?: OverpassElement[]; remark?: string };
  try {
    json = (await res.json()) as typeof json;
  } catch {
    throw new Error('Overpass answered with a body that is not JSON.');
  }
  if (!Array.isArray(json.elements)) throw new Error('Overpass answered without elements.');
  if (typeof json.remark === 'string' && /error|timed out/i.test(json.remark)) throw new Error('Overpass answered with a runtime error remark.');
  return json.elements;
}

/** The instance in use, retried once after 30 s, then each later instance on the list once (06:1.4). */
async function overpass(query: string, throttle: HostThrottle, state: { index: number; used: string[] }): Promise<OverpassElement[]> {
  const tries: Array<[number, number]> = [
    [state.index, 0],
    [state.index, 30_000],
  ];
  for (let i = state.index + 1; i < OVERPASS_INSTANCES.length; i++) tries.push([i, 0]);
  let last: unknown;
  for (const [index, delay] of tries) {
    if (delay > 0) await new Promise((r) => setTimeout(r, delay));
    const url = OVERPASS_INSTANCES[index]!.url;
    try {
      const els = await overpassOnce(url, query, throttle);
      state.index = index;
      if (!state.used.includes(url)) state.used.push(url);
      return els;
    } catch (e) {
      last = e;
      console.log(`Overpass try at ${new URL(url).host} failed (${e instanceof Error ? e.message : 'unknown error'}).`);
    }
  }
  throw last instanceof Error ? last : new Error('Overpass did not answer.');
}

function captureLogger(): { events: LogEvent[]; log(e: LogEvent): void } {
  const events: LogEvent[] = [];
  return { events, log: (e) => events.push(e) };
}

function lastKind(events: readonly LogEvent[], source: LogEvent['source']): LogEvent['kind'] | undefined {
  return events.filter((e) => e.source === source && e.kind !== 'pending' && e.kind !== 'cache-hit').at(-1)?.kind;
}

function failedKind(events: readonly LogEvent[], source: LogEvent['source']): SourceKind {
  return lastKind(events, source) === 'timeout' ? 'timed-out' : 'failed';
}

function sourceKinds(b: RecordBundle, claims: ClaimsFacts, events: readonly LogEvent[]): Record<StudySource, SourceKind> {
  const out = {} as Record<StudySource, SourceKind>;
  for (const s of ['flood', 'nri', 'disasters', 'nylsl', 'water', 'radon'] as const) {
    const row = b.checked.find((c) => c.source === s);
    out[s] =
      row === undefined
        ? 'failed'
        : row.result === 'answered'
          ? 'answered'
          : row.result === 'no data'
            ? 'no-record'
            : row.result === 'skipped'
              ? 'skipped'
              : failedKind(events, s);
  }
  const nb = b.nearby ?? { kind: 'not-covered' as const };
  out.nearby = nb.kind === 'answered' || nb.kind === 'few' ? 'answered' : nb.kind === 'not-covered' ? 'skipped' : nb.kind === 'timed-out' ? 'timed-out' : 'failed';
  out.claims =
    claims.state === 'answered'
      ? claims.fact && claims.fact.count > 0
        ? 'answered'
        : 'no-record'
      : claims.state === 'skipped'
        ? 'skipped'
        : claims.state === 'pending'
          ? 'timed-out'
          : failedKind(events, 'claims');
  return out;
}

const NOT_ASKED = Object.fromEntries(STUDY_SOURCES.map((s) => [s, 'not-asked'])) as Record<StudySource, SourceKind>;

async function main(): Promise<void> {
  const { keep } = parseArgs(process.argv.slice(2));
  const started = Date.now();
  const viewModel = await loadViewModel();
  mkdirSync(RAW_DIR, { recursive: true });
  const throttle = new HostThrottle(realClock, HOST_GAP_MS);
  const http = throttledHttp(fetchHttpClient({ userAgent: USER_AGENT }), throttle);
  const op = { index: 0, used: [] as string[] };

  try {
    const candidates: Record<string, number> = {};
    const sampled: Record<string, number> = {};
    const picks: Array<{ building: SampledBuilding; state: string }> = [];
    for (const [i, area] of AREAS.entries()) {
      const els = await overpass(overpassQuery(area.wikidata, 'boundary' in area ? area.boundary : 'administrative'), throttle, op);
      writeFileSync(join(RAW_DIR, `area-${i + 1}.json`), JSON.stringify(els));
      const boundaries = els.filter((e) => e.type === 'area');
      if (boundaries.length !== 1 || boundaries[0]!.tags?.name !== area.osmName) {
        throw new Error(`The boundary for ${area.name} did not check out (${boundaries.length} boundaries found).`);
      }
      const ok = els.filter((e) => e.type !== 'area' && e.tags !== undefined && qualifies(e.tags));
      const chosen = pickEvenly(ok, area.target);
      candidates[area.name] = ok.length;
      sampled[area.name] = chosen.length;
      for (const e of chosen) picks.push({ building: { area: area.name, osmType: e.type, osmId: e.id, tags: e.tags! }, state: area.state });
      console.log(`${area.name}: ${ok.length} qualifying candidates, ${chosen.length} sampled.`);
    }

    const lookups: LookupResult[] = [];
    for (const [i, p] of picks.entries()) {
      const logger = captureLogger();
      const service = createRecordsService({ clock: realClock, http, logger, cache: new MemoryCache(realClock) });
      const t0 = Date.now();
      const res = await service.lookup(addressLine(p.building.tags, p.state));
      const houseMs = Date.now() - t0;
      let result: LookupResult;
      if (res.state !== 'bundle') {
        const k = lastKind(logger.events, 'geocoder');
        const geocoder: GeocoderKind = k === 'answered' ? 'no-match' : k === 'timeout' ? 'timed-out' : 'failed';
        result = { building: p.building, geocoder, sources: NOT_ASKED, houseMs: null, rooms: null };
      } else {
        const b = res.bundle;
        const zip5 = b.place.zip5;
        const claims = b.claims.state === 'pending' && zip5 !== null ? await service.claims(zip5) : b.claims;
        const vm = viewModel(b);
        const nearbyShown = b.nearby?.kind === 'answered' || b.nearby?.kind === 'few';
        const rooms = Object.entries(vm.byRoom).filter(([room, it]) => it.ghosts.length + it.quiet.length + (it.counted?.length ?? 0) > 0 || (room === 'basement' && nearbyShown)).length;
        result = { building: p.building, geocoder: 'matched', sources: sourceKinds(b, claims, logger.events), houseMs, rooms };
      }
      lookups.push(result);
      console.log(`Lookup ${i + 1} of ${picks.length}: ${result.geocoder}${result.houseMs === null ? '' : `, house in ${secs(result.houseMs)}`}.`);
    }

    const meta: StudyMeta = {
      runDate: new Date(started).toLocaleDateString('en-CA'),
      durationMs: Date.now() - started,
      overpassInstances: op.used,
      candidates,
      sampled,
    };
    writeFileSync(REPORT, formatReport(aggregate(meta, lookups)));
    console.log(`Wrote docs/field-study.md: ${lookups.length} lookups in ${minutes(meta.durationMs)}.`);
  } finally {
    if (!keep) rmSync(RAW_DIR, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((e: unknown) => {
    console.error(`The field study stopped: ${e instanceof Error ? e.message : 'unknown error'}`);
    process.exitCode = 1;
  });
}
