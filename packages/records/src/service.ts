// The records service: lookup and claims (design sections 8 and 9), and the bundle (section 12).
import { MemoryCache } from './cache.ts';
import {
  classifyClaims,
  classifyDisasters,
  classifyFlood,
  classifyHazards,
  classifyRadon,
  classifyServiceLine,
  classifyWater,
  type Ctx,
  waterUnknown,
} from './classify.ts';
import type { Clock, HttpClient, Logger, LogEvent } from './deps.ts';
import { cleanValue } from './honesty.ts';
import {
  CLAIMS_BUDGET_MS,
  GEOCODER_BUDGET_MS,
  LOOKUP_BUDGET_MS,
  MAX_ADDRESS_CHARS,
  SOURCE_BUDGET_MS,
} from './limits.ts';
import {
  ADDRESS_HELP,
  CLAIMS_PENDING,
  CONNECTICUT_DISASTERS,
  FLOOD_TWICE,
  MESSAGES,
  messageFor,
  NO_ZIP,
  NYLSL_OUTSIDE_NY,
  OTHERS_BELOW,
} from './messages.ts';
import { silentLogger } from './http.ts';
import { normalizeForMatch } from './normalize/address.ts';
import type { Budget } from './budget.ts';
import {
  floodUrl,
  nriUrl,
  parseFlood,
  parseNri,
  parseRadon,
  parseWater,
  radonUrl,
  waterUrl,
} from './sources/arcgis.ts';
import { getParsed, getWithBackoff } from './sources/common.ts';
import {
  buildNearby,
  coveredSystem,
  nearbyCheckedLine,
  nearbyLabel,
  nearbyMessage,
  nearbyUrl,
  parseNearby,
  systemInfo,
} from './sources/lsl-nearby.ts';
import { buildUrl as geocoderUrl, parse as parseGeocoder } from './sources/geocoder.ts';
import {
  NYLSL_DATASET,
  NYLSL_FALLBACK_UPDATED,
  NYLSL_METADATA,
  nylslLink,
  nylslUrl,
  parseNylsl,
  parseNylslMetadata,
} from './sources/nylsl.ts';
import {
  claimsLink,
  claimsUrl,
  disastersLink,
  disastersUrl,
  parseClaimsPage,
  parseDisasterPage,
  readPages,
  type Declaration,
  type Paged,
} from './sources/openfema.ts';
import type {
  Checked,
  CheckedResult,
  ClaimsFacts,
  Finding,
  HttpsUrl,
  NearbyResult,
  NearbySide,
  Place,
  QuietRoom,
  RecordBundle,
  RecordSourceId,
  RecordsResponse,
  SourceResult,
} from './types.ts';
import { QUIET_HOUSE_LINE } from './types.ts';

export interface RecordsDeps {
  clock: Clock;
  http: HttpClient;
  logger: Logger;
  /** Shared across calls, so the 24-hour cache works (01:12). Made by the service when absent. */
  cache?: MemoryCache;
  /** For installation dates (01:6.12). Defaults to the clock's UTC year. */
  currentYear?: number;
}

/** The source keys of the checked list (06:5.1). */
export type ProgressSource = Checked['source'];
export type ProgressState = 'asking' | 'answered' | 'failed' | 'timed-out' | 'skipped';
/**
 * One step of a lookup (06:5.1). Each source gets one "asking" event, then one final event. A final event carries
 * the bundle built from the sources that have answered so far, so the page can light each room as it answers.
 */
export interface ProgressEvent {
  source: ProgressSource;
  state: ProgressState;
  /** The plain reason, for a failed, timed-out or skipped source. */
  message?: string;
  partial?: RecordBundle;
}
export interface LookupOptions {
  onProgress?: (event: ProgressEvent) => void;
}

export interface RecordsService {
  lookup(address: string, options?: LookupOptions): Promise<RecordsResponse>;
  claims(zip5: string): Promise<ClaimsFacts>;
}

/** The service made by createRecordsService: it can also ask one failed source again (06:5.2). */
export interface LiveRecordsService extends RecordsService {
  retrySource(source: ProgressSource, previous: RecordBundle, options?: LookupOptions): Promise<RecordBundle>;
}

export const SOURCE_LABELS: Readonly<Record<RecordSourceId, string>> = {
  flood: 'FEMA flood map (National Flood Hazard Layer)',
  nri: 'FEMA National Risk Index',
  disasters: 'FEMA disaster declarations',
  nylsl: 'New York lead service line inventory',
  water: 'EPA community water system boundaries',
  radon: 'EPA radon zone map',
  claims: 'FEMA flood insurance claims (NFIP)',
};

export const SOURCE_ORDER: readonly RecordSourceId[] = ['flood', 'nri', 'disasters', 'nylsl', 'water', 'radon', 'claims'];
/** The order of the checked list. Source 9 follows the water system it depends on (06:2.1). */
export const CHECKED_ORDER: readonly Checked['source'][] = ['flood', 'nri', 'disasters', 'nylsl', 'water', 'nearby', 'radon', 'claims'];
const NOT_COVERED: NearbyResult = { kind: 'not-covered' };

/** 01:1.1: trim, collapse white space, remove control characters. */
export function cleanAddress(raw: string): string {
  return raw.replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim();
}

/** Turns a parsed answer into a SourceResult, logging one event per call (design section 14). */
async function run<T>(
  deps: RecordsDeps,
  source: LogEvent['source'],
  url: string,
  link: HttpsUrl,
  budget: Budget,
  parse: (json: unknown) => T,
  logExtra: Pick<LogEvent, 'tract' | 'countyFips'> = {},
): Promise<SourceResult<T>> {
  const t0 = deps.clock.now();
  const got = await getParsed(deps, url, budget, parse);
  const durationMs = deps.clock.now() - t0;
  if (got.ok) {
    deps.logger.log({ source, kind: 'answered', status: got.status, durationMs, ...logExtra });
    return { state: 'answered', data: got.value, fetchedAt: new Date(deps.clock.now()).toISOString(), link };
  }
  deps.logger.log({ source, kind: got.kind, ...(got.status === undefined ? {} : { status: got.status }), durationMs, ...logExtra });
  return { state: 'failed', kind: got.kind, message: '' };
}

async function cached<T>(
  deps: RecordsDeps,
  cache: MemoryCache,
  key: string,
  source: LogEvent['source'],
  call: () => Promise<SourceResult<T>>,
): Promise<SourceResult<T>> {
  const hit = cache.get<SourceResult<T>>(key);
  if (hit) {
    deps.logger.log({ source, kind: 'cache-hit' });
    return hit.value;
  }
  const r = await call();
  if (r.state === 'answered') cache.set(key, r, deps.clock.now());
  return r;
}

interface NylslData {
  rows: ReturnType<typeof parseNylsl>;
  updated: string;
}

/** The raw result of each of sources 2 to 7. "pending" marks a source that has not answered yet. */
interface Raw {
  flood: SourceResult<ReturnType<typeof parseFlood>>;
  nri: SourceResult<ReturnType<typeof parseNri>>;
  disasters: SourceResult<Paged<Declaration>>;
  nylsl: SourceResult<NylslData>;
  water: SourceResult<ReturnType<typeof parseWater>>;
  radon: SourceResult<ReturnType<typeof parseRadon>>;
}
const PENDING = { state: 'pending' } as const;

interface Plan {
  prev?: RecordBundle;
  target?: ProgressSource;
  onProgress?: (event: ProgressEvent) => void;
}

function finalState(r: SourceResult<unknown>): ProgressState {
  if (r.state === 'failed') return r.kind === 'timeout' ? 'timed-out' : 'failed';
  if (r.state === 'skipped') return 'skipped';
  return 'answered';
}

function nearbyState(n: NearbyResult): ProgressState {
  if (n.kind === 'not-covered') return 'skipped';
  if (n.kind === 'failed' || n.kind === 'timed-out') return n.kind;
  return 'answered';
}

/** The line for a failed source (01:13). The flood map after two tries says so (06:8.2). */
function failLine(source: RecordSourceId, res: Extract<SourceResult<unknown>, { state: 'failed' }>, scope: Place['scopeWord'], others: boolean): string {
  if (source === 'flood' && res.retried) return others ? `${FLOOD_TWICE} ${OTHERS_BELOW}` : FLOOD_TWICE;
  return messageFor(source, res.kind, scope, others);
}

function eventMessage(source: RecordSourceId, r: SourceResult<unknown>, scope: Place['scopeWord']): string | undefined {
  if (r.state === 'failed') return failLine(source, r, scope, false);
  if (r.state === 'skipped') return r.message;
  return undefined;
}

/** A source that failed in the previous bundle and is not asked again: the same failure, read back from its line. */
function failedFrom<T>(source: RecordSourceId, line: string): SourceResult<T> {
  const kind = line.startsWith(MESSAGES[source].timeout) ? 'timeout' : 'error';
  return source === 'flood' && line.startsWith(FLOOD_TWICE) ? { state: 'failed', kind, message: '', retried: true } : { state: 'failed', kind, message: '' };
}

export function createRecordsService(deps: RecordsDeps): LiveRecordsService {
  const cache = deps.cache ?? new MemoryCache(deps.clock);
  const now = (): string => new Date(deps.clock.now()).toISOString();

  function startClaims(zip5: string): { settled: SourceResult<Paged<number>> | undefined; promise: Promise<SourceResult<Paged<number>>> } {
    return cache.getOrStart(MemoryCache.key('claims', zip5), () => readPagesClaims(zip5), CLAIMS_BUDGET_MS);
  }

  async function readPagesClaims(zip5: string): Promise<SourceResult<Paged<number>>> {
    const start = deps.clock.now();
    const got = await readPages(deps, { perCallMs: CLAIMS_BUDGET_MS, deadline: start + CLAIMS_BUDGET_MS }, (skip) => claimsUrl(zip5, skip), parseClaimsPage);
    const durationMs = deps.clock.now() - start;
    if (got.ok) {
      deps.logger.log({ source: 'claims', kind: 'answered', status: got.status, durationMs });
      return { state: 'answered' as const, data: got.value, fetchedAt: now(), link: claimsLink(zip5) };
    }
    deps.logger.log({ source: 'claims', kind: got.kind, durationMs });
    return { state: 'failed' as const, kind: got.kind, message: '' };
  }

  function claimsFacts(r: SourceResult<Paged<number>>, place: { scopeWord: Place['scopeWord'] }): ClaimsFacts {
    if (r.state === 'answered') {
      const ctx: Ctx = { logger: deps.logger, fetchedAt: r.fetchedAt, link: r.link };
      const out = classifyClaims(r.data, ctx);
      return out.noDataLine === undefined ? { state: 'answered', fact: out.fact } : { state: 'answered', fact: out.fact, noDataLine: out.noDataLine };
    }
    if (r.state === 'failed') return { state: 'failed', message: messageFor('claims', r.kind, place.scopeWord) };
    if (r.state === 'skipped') return { state: 'skipped', message: r.message };
    return { state: 'pending' };
  }

  async function lookup(rawAddress: string, options: LookupOptions = {}): Promise<RecordsResponse> {
    const address = cleanAddress(rawAddress);
    if (address === '' || address.length > MAX_ADDRESS_CHARS) return { state: 'refused', message: ADDRESS_HELP };
    const t0 = deps.clock.now();
    const deadline = t0 + LOOKUP_BUDGET_MS;

    const geo = await cached(deps, cache, MemoryCache.key('geocoder', normalizeForMatch(address)), 'geocoder', () =>
      run(deps, 'geocoder', geocoderUrl(address), geocoderUrl(address), { perCallMs: GEOCODER_BUDGET_MS, deadline }, parseGeocoder),
    );
    if (geo.state !== 'answered') {
      const kind = geo.state === 'failed' ? geo.kind : 'error';
      return { state: 'refused', message: messageFor('geocoder', kind, 'this area') };
    }
    if (geo.data.kind === 'no-match') return { state: 'refused', message: messageFor('geocoder', 'no data', 'this area') };
    const bundle = await readAll(geo.data.place, deadline, options.onProgress ? { onProgress: options.onProgress } : {});
    return { state: 'bundle', bundle };
  }

  /** 06:5.2: asks one source again for the place of `previous`, inside a new 9 second budget, and returns the merged bundle. */
  async function retrySource(source: ProgressSource, previous: RecordBundle, options: LookupOptions = {}): Promise<RecordBundle> {
    const deadline = deps.clock.now() + LOOKUP_BUDGET_MS;
    return readAll(previous.place, deadline, { prev: previous, target: source, ...(options.onProgress ? { onProgress: options.onProgress } : {}) });
  }

  /** Source 2 with its one retry (06:8.1). */
  async function runFlood(x: number, y: number, budget: Budget): Promise<SourceResult<ReturnType<typeof parseFlood>>> {
    const t0 = deps.clock.now();
    const got = await getWithBackoff(deps, floodUrl(x, y), budget, parseFlood);
    const durationMs = deps.clock.now() - t0;
    if (got.ok) {
      deps.logger.log({ source: 'flood', kind: 'answered', status: got.status, durationMs });
      return { state: 'answered', data: got.value, fetchedAt: now(), link: floodUrl(x, y, 'html') };
    }
    deps.logger.log({ source: 'flood', kind: got.kind, ...(got.status === undefined ? {} : { status: got.status }), durationMs });
    return got.tries === 2 ? { state: 'failed', kind: got.kind, message: '', retried: true } : { state: 'failed', kind: got.kind, message: '' };
  }

  /**
   * Reads every record source for a place (01:11). In a lookup every source is asked. In a retry only `target` is
   * asked; the others come from the cache, or, when they failed before and are not in the cache, stay failed.
   */
  async function readAll(place: Place, deadline: number, plan: Plan): Promise<RecordBundle> {
    const { x, y, tract, countyFips, state, zip5, housePart } = place;
    const budget: Budget = { perCallMs: SOURCE_BUDGET_MS, deadline };
    const { prev, target } = plan;
    const scope = place.scopeWord;
    const skipped = <T>(message: string): Promise<SourceResult<T>> => Promise.resolve({ state: 'skipped', message });
    const raw: Raw = { flood: PENDING, nri: PENDING, disasters: PENDING, nylsl: PENDING, water: PENDING, radon: PENDING };
    let nearbyNow: NearbyResult = prev?.nearby ?? NOT_COVERED;
    let claimsNow: ClaimsFacts = prev?.claims ?? { state: 'pending' };

    // 06:5.1: one asking event, then one final event with the partial bundle. The callback never changes the bundle.
    const tell = (source: ProgressSource, st: ProgressState, message?: string): void => {
      const cb = plan.onProgress;
      if (!cb || (target !== undefined && source !== target)) return;
      const e: ProgressEvent = {
        source,
        state: st,
        ...(message ? { message } : {}),
        ...(st === 'asking' ? {} : { partial: assemble(place, { ...raw }, claimsNow, nearbyNow, silentLogger) }),
      };
      try {
        cb(e);
      } catch {
        // A fault in the page never stops the lookup.
      }
    };
    const track = <K extends keyof Raw>(source: K, p: Promise<Raw[K]>): Promise<Raw[K]> => {
      tell(source, 'asking');
      return p.then((r) => {
        raw[source] = r;
        tell(source, finalState(r), eventMessage(source, r, scope));
        return r;
      });
    };
    const reuse = <T>(source: RecordSourceId, key: string, call: () => Promise<SourceResult<T>>): Promise<SourceResult<T>> => {
      if (!prev || source === target) return cached(deps, cache, key, source, call);
      const hit = cache.get<SourceResult<T>>(key);
      if (hit) {
        deps.logger.log({ source, kind: 'cache-hit' });
        return Promise.resolve(hit.value);
      }
      const row = prev.checked.find((c) => c.source === source);
      if (row?.result === 'failed') return Promise.resolve(failedFrom(source, row.line));
      return cached(deps, cache, key, source, call);
    };

    const claimsStart = prev || zip5 === null ? null : startClaims(zip5);

    const floodP = track('flood', reuse('flood', MemoryCache.key('flood', String(x), String(y)), () => runFlood(x, y, budget)));
    const nriP = track('nri', reuse('nri', MemoryCache.key('nri', tract), () => run(deps, 'nri', nriUrl(tract), nriUrl(tract, 'html'), budget, parseNri, { tract })));
    const disastersP = track(
      'disasters',
      state === '09'
        ? skipped<Paged<Declaration>>(CONNECTICUT_DISASTERS)
        : reuse('disasters', MemoryCache.key('disasters', countyFips), async () => {
            const start = deps.clock.now();
            const got = await readPages(deps, budget, (skip) => disastersUrl(state, countyFips, skip), parseDisasterPage);
            const durationMs = deps.clock.now() - start;
            deps.logger.log({ source: 'disasters', kind: got.ok ? 'answered' : got.kind, durationMs, countyFips });
            return got.ok
              ? { state: 'answered' as const, data: got.value, fetchedAt: now(), link: disastersLink(state, countyFips) }
              : { state: 'failed' as const, kind: got.kind, message: '' };
          }),
    );
    const nylslP = track(
      'nylsl',
      state !== '36'
        ? skipped<NylslData>(NYLSL_OUTSIDE_NY)
        : zip5 === null
          ? skipped<NylslData>(NO_ZIP)
          : reuse('nylsl', MemoryCache.key('nylsl', housePart, zip5), async (): Promise<SourceResult<NylslData>> => {
              const [rows, meta] = await Promise.all([
                run(deps, 'nylsl', nylslUrl(housePart, zip5), NYLSL_DATASET, budget, (j) => parseNylsl(j, housePart, zip5)),
                getParsed(deps, NYLSL_METADATA, budget, parseNylslMetadata),
              ]);
              if (rows.state !== 'answered') return rows;
              return { ...rows, data: { rows: rows.data, updated: meta.ok ? meta.value : NYLSL_FALLBACK_UPDATED } };
            }),
    );
    const waterP = track('water', reuse('water', MemoryCache.key('water', String(x), String(y)), () => run(deps, 'water', waterUrl(x, y), waterUrl(x, y, 'html'), budget, parseWater)));
    const radonP = track('radon', reuse('radon', MemoryCache.key('radon', String(x), String(y)), () => run(deps, 'radon', radonUrl(x, y), radonUrl(x, y, 'html'), budget, parseRadon)));
    // Source 9 starts when the water system answers, inside the same budget (06:2.1).
    const nearbyP: Promise<NearbyResult> =
      prev && target !== 'nearby' && target !== 'water'
        ? Promise.resolve(prev.nearby)
        : waterP.then(async (w) => {
            tell('nearby', 'asking');
            const n = await readNearby(w, x, y, budget);
            nearbyNow = n;
            tell('nearby', nearbyState(n), n.kind === 'failed' || n.kind === 'timed-out' ? nearbyCheckedLine(n) : undefined);
            return n;
          });

    // Source 8 has its own budget and does not hold back the house (01:10.9).
    let claimsRetry: Promise<ClaimsFacts> | null = null;
    if (!prev) {
      tell('claims', 'asking');
      if (claimsStart === null) {
        claimsNow = { state: 'skipped', message: NO_ZIP };
        tell('claims', 'skipped', NO_ZIP);
      } else {
        void claimsStart.promise.then((r) => {
          claimsNow = claimsFacts(r, place);
          tell('claims', finalState(r), eventMessage('claims', r, scope));
        });
      }
    } else if (target === 'claims' && zip5 !== null) {
      tell('claims', 'asking');
      claimsRetry = startClaims(zip5).promise.then((r) => {
        claimsNow = claimsFacts(r, place);
        tell('claims', finalState(r), eventMessage('claims', r, scope));
        return claimsNow;
      });
    }

    const [flood, nri, disasters, nylsl, water, radon, nearby] = await Promise.all([floodP, nriP, disastersP, nylslP, waterP, radonP, nearbyP]);

    let claims: ClaimsFacts;
    if (prev) claims = claimsRetry ? await claimsRetry : prev.claims;
    else if (claimsStart === null) claims = { state: 'skipped', message: NO_ZIP };
    else {
      const settled = claimsStart.settled ?? (await settledNow(claimsStart.promise));
      claims = settled === undefined ? { state: 'pending' } : claimsFacts(settled, place);
      if (settled === undefined) deps.logger.log({ source: 'claims', kind: 'pending' });
    }

    return assemble(place, { flood, nri, disasters, nylsl, water, radon }, claims, nearby, deps.logger);
  }
  /** Source 9: counts only, for the first covered PWSID the water system names (06:2.1, 06:2.2, 06:2.7). */
  async function readNearby(water: SourceResult<ReturnType<typeof parseWater>>, x: number, y: number, budget: Budget): Promise<NearbyResult> {
    if (water.state !== 'answered') return NOT_COVERED;
    const s = water.data.map((f) => coveredSystem(f.PWSID)).find((c) => c !== undefined);
    if (!s) return NOT_COVERED;
    const key = MemoryCache.key('nearby', s.pwsid, String(x), String(y));
    const hit = cache.get<NearbyResult>(key);
    if (hit) {
      deps.logger.log({ source: 'nearby', kind: 'cache-hit' });
      return hit.value;
    }
    const t0 = deps.clock.now();
    const got = await Promise.all(s.fields.map((f) => getParsed(deps, nearbyUrl(s, f.field, x, y), budget, (j) => parseNearby(j, f.field))));
    const durationMs = deps.clock.now() - t0;
    const sides: NearbySide[] = [];
    for (const [i, g] of got.entries()) {
      if (!g.ok) {
        deps.logger.log({ source: 'nearby', kind: g.kind, ...(g.status === undefined ? {} : { status: g.status }), durationMs });
        return { kind: g.kind === 'timeout' ? 'timed-out' : 'failed', system: systemInfo(s), message: nearbyMessage(s.name, g.kind) };
      }
      const f = s.fields[i]!;
      sides.push({ side: f.side, field: f.field, classes: g.value, total: g.value.reduce((n, c) => n + c.count, 0) });
    }
    deps.logger.log({ source: 'nearby', kind: 'answered', status: got[0]?.ok ? got[0].status : 200, durationMs });
    const r = buildNearby(s, sides, now());
    cache.set(key, r, deps.clock.now());
    return r;
  }

  /** Builds the bundle from the results. Pure apart from the logger, so the progress events can build partial bundles with a silent one. */
  function assemble(place: Place, r: Raw, claims: ClaimsFacts, nearby: NearbyResult, logger: Logger): RecordBundle {
    const findings: Finding[] = [];
    const quietRooms: QuietRoom[] = [];
    const letterFacts: RecordBundle['letterFacts'] = [];
    const checked: Checked[] = [];
    const messages: string[] = [];
    let floodInsuranceStatement = false;
    const scope = place.scopeWord;
    const ctx = (res: { fetchedAt: string; link: HttpsUrl }, version?: string): Ctx =>
      version === undefined
        ? { logger, fetchedAt: res.fetchedAt, link: res.link }
        : { logger, fetchedAt: res.fetchedAt, link: res.link, version };
    const results: Record<RecordSourceId, SourceResult<unknown> | ClaimsFacts> = { ...r, claims };
    const answeredCount = SOURCE_ORDER.filter((s) => results[s].state === 'answered').length;

    const fail = (source: RecordSourceId, res: SourceResult<unknown>): void => {
      if (res.state === 'failed') {
        const m = failLine(source, res, scope, answeredCount > 0);
        messages.push(m);
        checked.push({ source, label: SOURCE_LABELS[source], result: 'failed', line: m } as Checked);
      } else if (res.state === 'skipped') {
        messages.push(res.message);
        checked.push({ source, label: SOURCE_LABELS[source], result: 'skipped', line: res.message } as Checked);
      }
    };
    const ok = (source: RecordSourceId, result: CheckedResult, line: string): void => {
      checked.push({ source, label: SOURCE_LABELS[source], result, line } as Checked);
    };

    let serviceLineFinding: Finding | null = null;
    let locality: string | null = null;
    const hazardFindings: Finding[] = [];
    let floodFinding: Finding | null = null;
    let radonFinding: Finding | null = null;

    // Flood.
    if (r.flood.state === 'answered') {
      const out = classifyFlood(r.flood.data, ctx(r.flood));
      floodInsuranceStatement = out.floodInsuranceStatement;
      floodFinding = out.finding;
      if (out.quiet) quietRooms.push(out.quiet);
      ok('flood', r.flood.data.length === 0 ? 'no data' : 'answered', (out.finding ?? out.quiet)!.line);
    } else fail('flood', r.flood);

    // Risk index.
    if (r.nri.state === 'answered') {
      if (r.nri.data === null) {
        const line = messageFor('nri', 'no data', scope);
        messages.push(line);
        ok('nri', 'no data', line);
      } else {
        const out = classifyHazards(r.nri.data, ctx(r.nri, r.nri.data.NRI_VER ?? undefined));
        hazardFindings.push(...out.findings);
        quietRooms.push(...out.quiet);
        const high = out.findings.length;
        ok(
          'nri',
          'answered',
          `The FEMA National Risk Index rates ${high} of 18 hazards Very High or Relatively High for this census tract.`,
        );
      }
    } else fail('nri', r.nri);

    // Disasters.
    if (r.disasters.state === 'answered') {
      const out = classifyDisasters(r.disasters.data, scope, ctx(r.disasters));
      quietRooms.push(out.quiet);
      if (out.fact) letterFacts.push(out.fact);
      ok('disasters', out.fact ? 'answered' : 'no data', out.quiet.line);
    } else fail('disasters', r.disasters);

    // New York inventory.
    if (r.nylsl.state === 'answered') {
      const year = deps.currentYear ?? new Date(deps.clock.now()).getUTCFullYear();
      const data = r.nylsl.data;
      const zip5 = place.zip5 ?? '';
      const out = classifyServiceLine(data.rows, {
        ...ctx(r.nylsl, `rows updated ${data.updated}`),
        currentYear: year,
        linkFor: (street) => (street === '' ? r.nylsl.state === 'answered' ? r.nylsl.link : NYLSL_DATASET : nylslLink(zip5, street)),
      });
      serviceLineFinding = out.finding;
      locality = out.locality;
      if (out.quiet) quietRooms.push(out.quiet);
      ok('nylsl', data.rows.length === 0 ? 'no data' : 'answered', (out.finding ?? out.quiet)!.line);
    } else fail('nylsl', r.nylsl);

    // Water.
    let waterKnown = false;
    if (r.water.state === 'answered') {
      const fact = classifyWater(r.water.data, ctx(r.water));
      if (fact) {
        waterKnown = true;
        letterFacts.push(fact);
        ok('water', 'answered', fact.line);
      } else {
        const line = messageFor('water', 'no data', scope);
        ok('water', 'no data', line);
      }
    } else fail('water', r.water);
    // Source 9: a checked row when a covered layer was read; never a finding (06:2.6).
    if (nearby.kind !== 'not-covered') {
      const line = nearbyCheckedLine(nearby);
      const failed = nearby.kind === 'failed' || nearby.kind === 'timed-out';
      if (failed) messages.push(line);
      checked.push({ source: 'nearby', label: nearbyLabel(nearby.system.name), result: failed ? 'failed' : 'answered', line });
    }
    if (serviceLineFinding && !waterKnown) {
      letterFacts.push(waterUnknown(locality, { logger, fetchedAt: serviceLineFinding.fetchedAt, link: serviceLineFinding.link }));
    }

    // Radon.
    if (r.radon.state === 'answered') {
      const out = classifyRadon(r.radon.data, scope, ctx(r.radon, "EPA's Map of Radon Zones, 1993"));
      radonFinding = out.finding;
      if (out.quiet) quietRooms.push(out.quiet);
      ok('radon', r.radon.data === null ? 'no data' : 'answered', (out.finding ?? out.quiet)!.line);
    } else fail('radon', r.radon);

    // Claims.
    if (claims.state === 'answered') ok('claims', claims.fact ? 'answered' : 'no data', claims.fact?.line ?? claims.noDataLine ?? '');
    else if (claims.state === 'pending') ok('claims', 'pending', CLAIMS_PENDING);
    else {
      messages.push(claims.message);
      ok('claims', claims.state === 'failed' ? 'failed' : 'skipped', claims.message);
    }

    if (serviceLineFinding) findings.push(serviceLineFinding);
    findings.push(...hazardFindings);
    if (floodFinding) findings.push(floodFinding);
    if (radonFinding) findings.push(radonFinding);

    checked.sort((a, b) => CHECKED_ORDER.indexOf(a.source) - CHECKED_ORDER.indexOf(b.source));
    const place2: Place = { ...place, matchedAddress: cleanValue(place.matchedAddress) };
    return {
      version: 1,
      place: place2,
      findings,
      quietRooms,
      letterFacts,
      claims,
      nearby,
      checked,
      messages,
      floodInsuranceStatement,
      quietHouseLine: findings.length === 0 ? QUIET_HOUSE_LINE : null,
    };
  }

  async function claimsFor(zip5: string): Promise<ClaimsFacts> {
    if (!/^\d{5}$/.test(zip5)) return { state: 'failed', message: messageFor('claims', 'error', 'this area') };
    const r = await startClaims(zip5).promise;
    return claimsFacts(r, { scopeWord: 'this area' });
  }

  return { lookup, claims: claimsFor, retrySource };
}

/** The value of a promise if it has already settled, without waiting for anything else. */
async function settledNow<T>(p: Promise<T>): Promise<T | undefined> {
  const marker = Symbol('pending');
  const r = await Promise.race([p, Promise.resolve(marker)]);
  return r === marker ? undefined : (r as T);
}
