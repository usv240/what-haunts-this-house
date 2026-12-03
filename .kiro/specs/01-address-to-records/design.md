# Spec 01: Address to records. Design

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-11-18 | Kiro | First draft, against requirements rev 0.3. |
| 0.2 | 2026-11-18 | Kiro | Against requirements rev 0.4. TypeScript 7 with Next.js 15: the rule for the packages/web task (decision 6). Scope word from the county name's last word (section 6, `scopeWordFor`, P01.26). Radon queried at the point (section 6, cache keys). Connecticut disasters skipped (section 6, 8). The 405 and 500 messages are in the requirements table. Made-up fixture points and fixtures/README.md (section 15.2). Approved, except the radon and Connecticut corrections, which awaited review with requirements rev 0.4. |
| 0.3 | 2026-11-19 | Kiro | Against requirements rev 0.5. The radon and Connecticut corrections are reviewed and accepted. Section 17 becomes later-work notes, with the Connecticut geocoder note. Approved. |
| 0.4 | 2026-11-19 | Kiro | Section 5 adds `PerSource<T>`, added in task 1.4. Section 15.2: real New York rows and geocoder responses are edited in memory before any file is written (tasks rev 0.2). Approved. |
| 0.5 | 2026-11-22 | Kiro | Section 7.3 and the section 15.4 P01.8 row: `installDate(raw, currentYear)` also shows a year alone and an M/D/YYYY date as YYYY-MM-DD, each only with a year from 1800 to `currentYear`; "NULL" and the T form give "no date recorded" (requirements rev 0.6). |
| 0.6 | 2026-12-03 | Kiro | Against requirements rev 0.8 (shipping scope for Dec 4, approved by the user on Dec 3). New section 18: the same service in the browser, with a JSONP geocoder client and a fetch client. `cache.ts` and `limiter.ts` hash with a small synchronous SHA-256 in `sha256.ts`, because `node:crypto` is not in the browser. Decision 6 result recorded: Next.js 15 needs the TypeScript JavaScript API, which TypeScript 7 does not ship, so `packages/web` holds TypeScript 5.9 for Next's own use and the root check stays on TypeScript 7. Properties P01.27 and P01.28. |

## 1. Overview

Spec 01 builds one TypeScript package, `packages/records`, plus two thin Next.js route files that call it. The package holds every rule in requirements.md: the source clients, the normalizers, the classification into findings, quiet rooms and letter facts, the template lines, the cache, the rate limiter, the budgets and the two route handlers. It has no framework code, so Vitest tests it directly with fakes.

Decisions:

1. **Framework-free core.** The route handlers take a plain request object (`method`, `headers`, `bodyText`) and return a plain response (`status`, `json`). The Next.js files in `packages/web/app/api/records/route.ts` and `packages/web/app/api/claims/route.ts` only adapt `Request` to that shape. Spec 02 builds the rest of `packages/web`.
2. **Next.js 15, not 16.** Amplify Hosting compute supports Next.js 12 through 15 (verified.md Part 4). The latest on npm is 16.4.6. `packages/web` pins `next@15`.
3. **Everything injected.** The clock, the HTTP client, the logger and the rate limiter salt are parameters. Tests pass a fake clock and a fake HTTP client that reads fixtures, so no test touches the network (testing.md).
4. **No work after the response.** Amplify Hosting does not support running code after a response (`unstable_after`, verified.md Part 4), so a source 8 call that outlives the records request may be frozen or lost. The claims route treats such a call as absent once its 10 second budget has passed (section 9).
5. **One honesty gate.** Every template line passes through `finalizeLine` (section 12). It enforces copy.md and H1, H4 and H9 at run time, so a recorded value cannot smuggle a banned word into a line.
6. **TypeScript 7 with Next.js 15.** The task that sets up `packages/web` runs `next build` under the repository's TypeScript 7.0.2. If Next's build-time type check fails under TypeScript 7, `next.config` sets `typescript.ignoreBuildErrors: true`, and the package's `build` script runs `npm run typecheck` before `next build`, so types are still checked on every build. No second TypeScript version is installed. That task records the result on the line below.
   - Result, Dec 3, 2026: the `typescript` package at 7.0.2 ships only `lib/tsc.js`, `lib/getExePath.js` and `lib/version.cjs`, with no compiler API. Next.js 15 reads `tsconfig.json` through the TypeScript compiler API (`readConfigFile` and `parseJsonConfigFileContent`) before each build, and `ignoreBuildErrors` skips only the type check. So decision 6 is revised: `packages/web` lists `typescript@^5.9.0` as a dev dependency (5.9.3 installed), used only by Next inside `packages/web`, with `typescript.ignoreBuildErrors: true`. `npm run typecheck` at the root still checks every file with TypeScript 7, and CI runs it before the build.

## 2. Layout

```
packages/records/
  package.json                  name "@what-haunts/records", "type": "module"
  src/
    limits.ts                   every named number (section 3)
    types.ts                    the data shapes (section 5)
    deps.ts                     Clock, HttpClient, Logger interfaces (section 4)
    clock.ts                    realClock
    http.ts                     fetchHttpClient (User-Agent, AbortSignal)
    log.ts                      consoleLogger, LogEvent
    budget.ts                   callWithBudget: timeout and one retry (section 8)
    cache.ts                    MemoryCache: TTL, 500-entry cap, in-flight map (section 9)
    limiter.ts                  FixedWindowLimiter, clientIp, clientKey (section 10)
    soql.ts                     quoteLiteral, readLiteral
    normalize/
      category.ts               normalizeCategory (requirement 7)
      address.ts                normalizeForMatch, splitHousePart, zip5Of
      dates.ts                  installDate
    sources/
      geocoder.ts  flood.ts  nri.ts  disasters.ts
      nylsl.ts  water.ts  radon.ts  claims.ts
    classify/
      flood.ts  hazards.ts  disasters.ts  service-line.ts
      water.ts  radon.ts  claims.ts
    templates.ts                template lines (section 12)
    messages.ts                 every fixed message (requirement 13 and section 12)
    honesty.ts                  finalizeLine, bannedWords, numbersAndDates (section 13)
    bundle.ts                   assembleBundle
    service.ts                  createRecordsService: lookup, claims
    handlers.ts                 handleRecordsRoute, handleClaimsRoute (section 11)
    app/claims-client.ts        loadClaimsForLetter, browser-safe (section 9.4)
    index.ts                    server entry
  test/
    fake-clock.ts  fake-http.ts  capture-logger.ts  fixtures.ts  arbitraries.ts
    *.test.ts
packages/web/
  app/api/records/route.ts      POST only, calls handleRecordsRoute
  app/api/claims/route.ts       POST only, calls handleClaimsRoute
fixtures/
  <source>/<case>.json          recorded responses (section 15.2)
```

`app/claims-client.ts` imports nothing from `node:*`, so the App can bundle it. Everything else is server-only.

## 3. Named numbers (`limits.ts`)

All the numbers from requirements.md live here as exported constants. No other module writes a literal for them.

```ts
export const RECORDS_PER_CLIENT = 10;
export const CLAIMS_PER_CLIENT = 10;
export const RECORDS_PER_INSTANCE = 120;
export const WINDOW_SECONDS = 60;

export const GEOCODER_BUDGET_MS = 5_000;       // 01:11.2
export const SOURCE_BUDGET_MS = 5_000;         // 01:11.3, sources 2 to 7
export const LOOKUP_BUDGET_MS = 9_000;         // 01:11.3, whole records route
export const CLAIMS_BUDGET_MS = 10_000;        // 01:11.4, per source 8 call
export const APP_CLAIMS_WAIT_MS = 12_000;      // 01:10.12
export const RETRY_MIN_REMAINING_MS = 1_500;   // 01:11.6

export const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 01:12.1
export const CACHE_MAX_ENTRIES = 500;            // 01:12.8

export const MAX_ADDRESS_CHARS = 200;          // 01:1.2
export const MAX_BODY_BYTES = 2_048;           // 01:1.3
export const PAGE_SIZE = 1_000;                // sources 4, 5 and 8
export const SALT_BYTES = 16;                  // 01:17.8
```

## 4. Injected dependencies (`deps.ts`)

```ts
export interface Clock {
  now(): number;                                   // milliseconds since the epoch
  sleep(ms: number, signal?: AbortSignal): Promise<void>; // rejects with AbortError if aborted
}

export interface HttpResponse { status: number; json: unknown }
export interface HttpClient {
  // GET only. Throws NetworkError on a transport failure or an unparseable body.
  get(url: string, init: { signal: AbortSignal }): Promise<HttpResponse>;
}

export type LogKind = 'answered' | 'no-data' | 'timeout' | 'error' | 'skipped' | 'pending'
  | 'cache-hit' | 'rate-limited' | 'honesty-fallback';
export interface LogEvent {
  source: SourceId | 'records-route' | 'claims-route';
  kind: LogKind;
  status?: number;        // HTTP status
  durationMs?: number;
  tract?: string;         // 11 digits
  countyFips?: string;    // 5 digits
}
export interface Logger { log(event: LogEvent): void }

export interface ServiceDeps {
  clock: Clock;
  http: HttpClient;
  logger: Logger;
  salt: Uint8Array;       // SALT_BYTES random bytes, made once at process start
}
```

`LogEvent` has no free-text field. That is how 01:16.2 is enforced by the compiler: a log line cannot carry an address, a URL or an IP (H8).

`fetchHttpClient` sets `User-Agent: what-haunts-this-house/0.1 (+<repository URL>)` on every call (01:11.7), uses the global `fetch` with the signal, and maps a JSON parse failure to `NetworkError`. It never puts the URL in an error message, because the URL holds the point or the address (01:16.3).

## 5. Data shapes (`types.ts`)

```ts
export type SourceId =
  | 'geocoder' | 'flood' | 'nri' | 'disasters' | 'nylsl' | 'water' | 'radon' | 'claims';
export type RecordSourceId = Exclude<SourceId, 'geocoder'>;
export type PerSource<T> = { readonly [K in RecordSourceId]: T }; // one value per record source, so a missing or extra source is a type error (01:11.9)
export type HttpsUrl = `https://${string}`;
export type RecordValue = string | number | boolean | null;
export type RecordFields = Readonly<Record<string, RecordValue>>;

export interface Place {
  matchedAddress: string;      // 01:2.3, shown to the visitor, never logged
  housePart: string;           // "1300 PERDIDO ST"
  zip5: string | null;
  x: number; y: number;        // the point
  state: string;               // "22"
  countyFips: string;          // "22071"
  countyName: string | null;   // "Orleans Parish", from the Counties layer (01:2.2)
  scopeWord: ScopeWord;        // from countyName (01:2.8)
  tract: string;               // "22071013400"
}

export type SourceResult<T> =
  | { state: 'answered'; data: T; fetchedAt: string; link: HttpsUrl }
  | { state: 'failed'; kind: 'timeout' | 'error'; message: string }
  | { state: 'skipped'; message: string }
  | { state: 'pending' };      // source 8 only (01:10.9)

export type CheckedResult = 'answered' | 'no data' | 'failed' | 'skipped' | 'pending';
export interface Checked { source: RecordSourceId; label: string; result: CheckedResult; line: string }

export type Scope = 'address' | 'point' | 'street' | 'tract' | 'county' | 'zip';
export type ScopeWord = 'this county' | 'this parish' | 'this borough' | 'this city' | 'this area';

interface Item {
  id: string;                  // stable, for example "hazard:HRCN"
  source: RecordSourceId;
  scope: Scope;
  line: string;                // the template line, after finalizeLine
  record: RecordFields;        // every raw and derived value the line uses (01:15.6)
  link: HttpsUrl;              // 01:14.1
  version?: string;            // NRI_VER, the inventory update date, ... (01:14.3)
  fetchedAt: string;           // ISO time (01:12.6)
  partial?: boolean;           // 01:5.7
}

export type FindingKind = 'service-line' | 'hazard' | 'flood-zone' | 'radon';
export interface Finding extends Item { kind: FindingKind; hazard?: HazardCode }

export type QuietKind = FindingKind | 'disaster-history';
export interface QuietRoom extends Item { kind: QuietKind; hazard?: HazardCode }

export type LetterFact =
  | (Item & { kind: 'disaster-history' })
  | (Item & { kind: 'water-system'; systems: WaterSystem[] })
  | (Item & { kind: 'water-system-unknown'; locality: string })   // 01:8.7
  | (Item & { kind: 'nfip-claims'; count: number; years: YearCount[] | null });

export type ClaimsFacts =
  | { state: 'answered'; fact: LetterFact & { kind: 'nfip-claims' } | null; noDataLine?: string }
  | { state: 'failed'; message: string }
  | { state: 'skipped'; message: string }
  | { state: 'pending' };

export interface RecordBundle {
  version: 1;
  place: Place;
  findings: Finding[];
  quietRooms: QuietRoom[];
  letterFacts: LetterFact[];   // disasters and water system
  claims: ClaimsFacts;         // source 8, may be pending
  checked: Checked[];          // one per record source, in source order (01:14.4)
  messages: string[];          // failure and skipped messages, in source order
  floodInsuranceStatement: boolean;          // 01:15.7, H7
  quietHouseLine: 'No high ratings on these records.' | null; // 01:15.5
}

export type RecordsResponse =
  | { state: 'bundle'; bundle: RecordBundle }
  | { state: 'refused'; message: string };   // 01:1.2 and requirement 2 failures
```

Notes:

- `record` holds derived values too, such as the distinct disaster count or the number of distinct years of loss. H5 compares a line with this object, so every number a line states is in it (01:15.2).
- `HttpsUrl` makes a link without `https://` a type error (H6). `bundle.ts` also checks it at run time.
- `quietHouseLine` is set if and only if `findings` is empty.

## 6. Source clients

Each module in `src/sources/` exports two pure functions and one effectful one:

```ts
export function buildUrl(input: In): HttpsUrl;              // pure, tested with fixtures
export function parse(json: unknown): Parsed | ParseError;  // pure, tested with fixtures
export function fetchX(deps: ServiceDeps, input: In, budget: Budget): Promise<SourceResult<Parsed>>;
```

`fetchX` is always `callWithBudget` (section 8) around `deps.http.get(buildUrl(input))` and `parse`. A body that does not parse into `Parsed` is a failure of kind "error" (glossary, "Failure kind"). For ArcGIS sources, `parse` returns `ParseError` when the body has an `error` object, whatever the HTTP status (01:3.3, 01:4.8).

| Source | Module | Request (verified.md) | Parsed fields (verified.md) | Link |
|---|---|---|---|---|
| 1 Census geocoder | `geocoder.ts` | Part 1 "Census geocoder", with `layers=Census Tracts,Counties` (Part 4) | `matchedAddress`; `coordinates.x`, `coordinates.y`; `Census Tracts[0]`: `GEOID`, `STATE`, `COUNTY`, `TRACT`; `Counties[0]`: `NAME` (Part 4) | none (the geocoder is not a record source) |
| 2 NFHL layer 28 | `flood.ts` | Part 1 "FEMA NFHL", point query, `outFields=FLD_ZONE,ZONE_SUBTY,SFHA_TF,DFIRM_ID`. Never `EFF_DATE` (Part 1 finding) | every feature's `FLD_ZONE`, `ZONE_SUBTY`, `SFHA_TF`, `DFIRM_ID` | the query URL |
| 3 NRI tracts | `nri.ts` | Part 1 "FEMA National Risk Index", `where=TRACTFIPS='<tract>'`, `outFields` = `NRI_VER,RISK_RATNG` and the 18 `_RISKR` fields | those 20 fields; hazard names from the field aliases (Part 4) | the query URL |
| 4 Disaster declarations | `disasters.ts` | Part 1 "OpenFEMA Disaster Declarations Summaries v2", filter on `fipsStateCode` and `fipsCountyCode`, `$top=1000`, `$skip`, `$count=true` | `disasterNumber`, `declarationType`, `incidentType`, `declarationTitle`, `declarationDate`, `incidentBeginDate`; `metadata.count` | `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries?$filter=...` for the county |
| 5 NY inventory | `nylsl.ts` | Part 1 "New York State Lead Service Line Inventory"; the `$where` forms `upper(street_address)='...' AND zip_code='...'` and `street_address like '...'` both answered (Part 1, Part 2 Buffalo query). Metadata from `api/views/j63k-4n92.json` (`rowsUpdatedAt`) | the 11 fields in 01:6.11 (column list in Part 1) | the resource URL for the row's ZIP and street |
| 6 Water systems | `water.ts` | Part 3 "Source 6", point query, `outFields` as in data.md | `PWSID`, `PWS_Name`, `Symbology_Field`, `Data_Provider_Type`, `Population_Served_Count`, `Detailed_Facility_Report` | the query URL; ECHO report link as `version` |
| 7 Radon zones | `radon.ts` | Part 2 "EPA county radon zones", point query (the by-FIPS form fails for codes with a leading zero, Part 5) | `CountyFIPS`, `CountyName`, `StateName`, `RadonZone` | the query URL |
| 8 NFIP claims | `claims.ts` | Part 3 "Source 8", `$filter=reportedZipCode eq '<zip5>'`, `$select=yearOfLoss`, `$top=1000`, `$skip`, `$count=true`. No `$apply` (ignored, Part 3) | `metadata.count`, each `yearOfLoss` | `https://www.fema.gov/api/open/v3/NfipClaims` with the same filter |

Source-specific notes:

- **Paging (sources 4 and 8).** `fetchX` reads page 1, then further pages while a page holds `PAGE_SIZE` rows and the budget lasts. Each page is its own `http.get` inside the same budget. When the budget ends between pages, the result is "answered" with `complete: false` (01:5.7, 01:10.4). Retry (section 8) applies to each page call, and counts against "no call more than twice" per page.
- **NY inventory query (source 5).** The house part splits into a house number and a street (`splitHousePart`). The query is `$where=zip_code=<q(zip5)> AND upper(street_address) like <q('%' + core + '%')>`, `$select` the 11 fields, `$limit=1000`, where `core` is the street name without its suffix (for "16 EXAMPLE AVE", "EXAMPLE") and `q` is `quoteLiteral` (01:6.3). `core` is cut to the characters A to Z, 0 to 9 and space before it goes in the pattern, so it holds no `%`, `_` or quote. The candidate rows are then filtered in code (section 7.2), and every row that is not a match is dropped before the result reaches the cache (01:6.4).
- **NY metadata.** `rowsUpdatedAt` from the metadata endpoint gives the inventory's `version` (01:6.15). It is fetched with the rows, cached for 24 hours like any source response, and, if it fails, replaced by the configured date "2026-10-06" from verified.md Part 1.
- **Geocoder ZIP5.** `zip5Of(matchedAddress)` takes the last comma-separated part if it is exactly five digits, else `null` (01:2.6).
- **County name and scope word.** `geocoder.parse` keeps `Counties[0].NAME` as `countyName` (01:2.2). `scopeWordFor(countyName)` in `templates.ts` takes the last space-separated word, lowercases it, and maps "county", "parish", "borough" and "city" to "this county", "this parish", "this borough" and "this city". Any other word, an empty name or a missing Counties layer gives "this area" (01:2.8). The observed names in 01:2.8 are the example test (verified.md Part 5).
- **Connecticut.** When `place.state` is "09", `lookup` does not call source 4 and records it as skipped with the 01:13.9 message (01:5.9). Sources 3 and 7 are unaffected: the risk index uses the planning regions, and the radon layer is read at the point (verified.md Part 5).

### 6.1 Fakes

`test/fake-http.ts` implements `HttpClient` from a script:

```ts
interface Step {
  match: (url: URL) => boolean;   // for example by host, path and a decoded parameter
  latencyMs: number;              // advanced on the fake clock
  outcome: { status: number; fixture: string } | { status: number; json: unknown } | 'network-error';
}
class FakeHttp implements HttpClient {
  constructor(clock: FakeClock, steps: Step[]);
  calls: { url: URL; startedAt: number; aborted: boolean }[];  // for P01.16 and P01.24
}
```

It waits `latencyMs` on the fake clock, honours the `AbortSignal`, and throws on an unmatched URL, so a test cannot reach a real host by accident. `test/fixtures.ts` loads `fixtures/<source>/<case>.json` relative to the repository root.

`test/fake-clock.ts`:

```ts
class FakeClock implements Clock {
  constructor(startMs: number);
  now(): number;
  sleep(ms: number, signal?: AbortSignal): Promise<void>;
  advance(ms: number): Promise<void>;  // fires due timers in time order, flushing promise jobs between them
  runAll(): Promise<void>;             // advances until no timer is left
}
```

`test/capture-logger.ts` records every `LogEvent` and also serializes it the way `consoleLogger` does, so P01.22 scans the exact text that would reach the logs.

## 7. Normalizers

### 7.1 Category (`normalize/category.ts`)

```ts
export type Category = 'lead' | 'galvanized requiring replacement' | 'unknown' | 'non-lead' | 'no service';
export function letterFold(s: string): string;               // lowercase, keep a to z only
export function normalizeCategory(raw: string | null | undefined): Category;
export const SEVERITY: readonly Category[];                   // most serious first (01:6.7)
```

`normalizeCategory` looks the letter-folded value up in one frozen `Map` built from the table in 01:7.3. A miss, a missing value or an empty fold returns "unknown" (01:7.4). The canonical labels fold into the map too ("noservice", "nonlead", "galvanizedrequiringreplacement"), which gives idempotence (P01.4).

### 7.2 Address match (`normalize/address.ts`)

```ts
export function normalizeForMatch(s: string): string;     // the glossary's "Address normalization"
export function splitHousePart(s: string): { number: string | null; street: string };
export function matchKind(row: string, housePart: string): 'address' | 'street' | 'none';
```

`normalizeForMatch` uppercases, cuts at the first ";", removes periods, collapses spaces, and maps suffix and direction words to their short USPS forms with one table (AVENUE to AVE, STREET to ST, EAST to E, and so on). `splitHousePart` treats a first token of digits, optionally with one letter or a "-digits" part ("12B", "37-10"), as the house number.

`matchKind` normalizes both sides, then:

- "address" when both have a house number, the numbers are equal and the streets are equal;
- "street" when the row has no house number and its street equals the house part's street;
- "none" otherwise. A row with a different house number is never a match of either kind (P01.6).

The ZIP check (`zip_code` equals ZIP5) is done by the query and checked again in code.

### 7.3 Installation dates (`normalize/dates.ts`)

`installDate(raw, currentYear)` reads a recorded installation date. It trims the value first.

- YYYY-MM-DD: returned as written when it is a calendar date (UTC round trip).
- M/D/YYYY: returned as YYYY-MM-DD when it is a calendar date.
- Four digits: returned as the year.
- Each form is kept only when its year is from 1800 to `currentYear`.
- Anything else gives "no date recorded". That includes "0", blank, "1950-13-40", "2/30/1950", "1799", "2027" when `currentYear` is 2026, "9863-01-01", "1/1/9863", "NULL", "TRUE" and the T timestamp form.

`currentYear` is passed in, so tests do not depend on the clock. The lead line template is unchanged: "Public side installed: 1950." (01:6.12)

### 7.4 SoQL literals (`soql.ts`)

`quoteLiteral(s)` returns `'` + `s` with every `'` doubled + `'`. `readLiteral(q)` is its inverse, used only by tests. Query strings are built only from `quoteLiteral` output and fixed text (01:6.3, P01.9).

## 8. Order, budgets and retries (`budget.ts`, `service.ts`)

```ts
export interface Budget { perCallMs: number; deadline: number } // deadline is an absolute clock time
export function callWithBudget<T>(
  clock: Clock, budget: Budget,
  attempt: (signal: AbortSignal) => Promise<T>,
  isRetryable: (e: unknown) => boolean,          // NetworkError, or HTTP 5xx
): Promise<{ ok: true; value: T } | { ok: false; kind: 'timeout' | 'error' }>;
```

Algorithm:

1. `end = min(clock.now() + perCallMs, deadline)`.
2. Start the attempt with a fresh `AbortController`. Race it against `clock.sleep(end - now)`.
3. If the sleep wins, abort the attempt and return "timeout".
4. If the attempt fails with a retryable error and `end - clock.now() >= RETRY_MIN_REMAINING_MS`, make one second attempt against the same `end`. Otherwise return "error".
5. There is never a third attempt (01:11.6).

`createRecordsService(deps)` returns:

```ts
interface RecordsService {
  lookup(address: string): Promise<RecordsResponse>;
  claims(zip5: string): Promise<ClaimsFacts>;
}
```

`lookup`:

```mermaid
sequenceDiagram
  participant R as records route
  participant S as lookup()
  participant G as geocoder
  participant P as sources 2 to 7
  participant C as source 8
  R->>S: address (after 01:1.1)
  S->>G: budget 5 s (cache first)
  G-->>S: place, or a refusal (01:2.4, 01:2.5)
  par in parallel
    S->>P: each with min(5 s, 9 s total) (cache first)
  and
    S->>C: started, 10 s budget, kept in the in-flight map
  end
  P-->>S: six source results
  S-->>R: bundle, claims answered or "pending"
```

1. `t0 = clock.now()`. `deadline = t0 + LOOKUP_BUDGET_MS`.
2. The geocoder runs with `{ perCallMs: GEOCODER_BUDGET_MS, deadline }`, through the cache.
3. Sources 2 to 7 start together, each with `{ perCallMs: SOURCE_BUDGET_MS, deadline }`, through the cache. Sources 5 and 8 are skipped with their messages when ZIP5 is missing (01:2.6). Source 5 is skipped outside state "36" (01:6.2). Source 4 is skipped in state "09" (01:5.9).
4. Source 8 starts at the same time through `cache.getOrStart` (section 9), with its own `{ perCallMs: CLAIMS_BUDGET_MS, deadline: start + CLAIMS_BUDGET_MS }` (01:11.4).
5. `lookup` awaits the six results of step 3 (`Promise.all`, each already bounded), then reads source 8 without waiting: if its promise has settled, the claims facts go in the bundle; otherwise `claims` is `{ state: 'pending' }` (01:10.9, 01:11.5).
6. `assembleBundle` classifies each result (section 12) and fills `checked`, `messages`, `floodInsuranceStatement` and `quietHouseLine`.

The 9 second deadline bounds every step-3 call, so the bundle is returned by `t0 + 9 s` plus processing time, whatever the sources do (P01.16).

## 9. Cache and the claims route

### 9.1 `MemoryCache` (`cache.ts`)

```ts
class MemoryCache {
  constructor(clock: Clock, maxEntries = CACHE_MAX_ENTRIES, ttlMs = CACHE_TTL_MS);
  static key(source: SourceId, ...parts: string[]): string;  // hex SHA-256 of source and parts, joined by "\u0000"
  get<T>(key: string): { value: T; fetchedAt: number } | undefined;
  set<T>(key: string, value: T, fetchedAt: number): void;
  getOrStart<T>(key: string, start: () => Promise<SourceResult<T>>, budgetMs: number):
    { settled: SourceResult<T> | undefined; promise: Promise<SourceResult<T>> };
}
```

- Entries are kept in a `Map` in insertion order, which is fetch-time order because `set` deletes and re-inserts a key. `set` on a full cache first deletes the first key of the map, the oldest (01:12.8).
- `get` deletes and ignores an entry whose age is `ttlMs` or more (01:12.5). Every `get` and `set` also drops expired entries from the front of the map, so expired entries never outlive the next cache access.
- `set` is called only for "answered" results (01:12.4).
- Keys (01:12.2): geocoder `key('geocoder', normalizedAddress)`; flood, water and radon `key(s, String(x), String(y))`; NRI `key('nri', tract)`; disasters `key('disasters', countyFips)`; NY inventory `key('nylsl', housePart, zip5)`; claims `key('claims', zip5)`. Only the hex hash is stored (01:12.3).
- The cache lives in module scope in server memory. It is never written to disk or to a shared store (01:12.7).

### 9.2 In-flight source 8 calls

`getOrStart` keeps a second `Map` from key to `{ promise, startedAt }`, separate from the 500 cache entries:

- a cache hit returns `settled` at once;
- an in-flight entry younger than `budgetMs` is joined, not restarted (P01.24, "no second source 8 call");
- an in-flight entry `budgetMs` old or older is dropped as dead and a new call starts. This covers an instance that was frozen after the records response (decision 4 in section 1);
- when the promise settles, the in-flight entry is removed, and an "answered" result is put in the cache (01:10.8).

### 9.3 `claims(zip5)` and the claims route

`claims(zip5)` calls `getOrStart(key('claims', zip5), ...)` and awaits the promise. Because each call has a 10 second budget and a joined call is at most 10 seconds old, the answer comes within 10 seconds of the start of the call it returns (01:10.10). A claims request on another instance starts its own call, which the requirements accept (about 20 seconds in the worst case).

### 9.4 App side (`app/claims-client.ts`)

```ts
export function loadClaimsForLetter(
  post: (zip5: string, signal: AbortSignal) => Promise<ClaimsFacts>,
  clock: { sleep(ms: number, signal?: AbortSignal): Promise<void> },
  zip5: string,
): Promise<ClaimsFacts>;
```

It races `post` against `sleep(APP_CLAIMS_WAIT_MS)`. If the sleep wins, it aborts the request and resolves to `{ state: 'failed', message: <NFIP timeout message> }` (01:10.12). The promise resolves exactly once, so a late answer cannot change the letter. Spec 03 calls it. `zip5` goes in the POST body as `{"zip5":"70112"}` (01:1.6).

## 10. Rate limits (`limiter.ts`)

```ts
export function clientIp(headers: Headers | Record<string, string | undefined>): string;
export function clientKey(ip: string, salt: Uint8Array): string;  // hex SHA-256 of salt and ip
export class FixedWindowLimiter {
  constructor(clock: Clock, limit: number, windowMs: number);
  hit(key: string): { allowed: true } | { allowed: false; retryAfterSeconds: number };
}
```

- `clientIp` returns the last comma-separated entry of `X-Forwarded-For`, trimmed, or "no-forwarded-for" when the header is missing or the last entry is empty (01:17.6). Spec 04 checks this on the deployed app (verified.md Part 4).
- `clientKey` hashes the salt and the IP. The salt is `SALT_BYTES` bytes from `crypto.getRandomValues`, made once when the module loads, held in a closure and never exported, stored or logged (01:17.8).
- `FixedWindowLimiter` keeps `Map<key, { start, count }>`. `hit(key)`:
  1. drops every entry whose window has ended (`now >= start + windowMs`), so no key outlives its window past the next access (01:17.9);
  2. finds or creates the entry, with `start = now` for a new one;
  3. increments `count` first, so refused requests count too (01:17.7);
  4. allows the request if `count <= limit`, else refuses with `retryAfterSeconds = max(1, ceil((start + windowMs - now) / 1000))` (01:17.5).
- Three limiters exist per process: records per client (`RECORDS_PER_CLIENT`), claims per client (`CLAIMS_PER_CLIENT`), and records per instance (`RECORDS_PER_INSTANCE`, one fixed key "instance"). All use `WINDOW_SECONDS * 1000`.
- Order on the records route: the per-client limiter is hit first, then the instance limiter is hit (both always, so both windows count the request, 01:17.7). If the client is over, the client message is used; else if the instance is over, the instance message is used (01:17.3, 01:17.4).
- The limiter logs only `{ source: 'records-route', kind: 'rate-limited' }`, with no key and no IP (01:17.10).

## 11. Route handlers (`handlers.ts`)

```ts
export interface PlainRequest { method: string; headers: Record<string, string | undefined>; bodyText: string }
export interface PlainResponse { status: number; json: unknown }
export function handleRecordsRoute(svc: RecordsService, limits: Limiters, req: PlainRequest): Promise<PlainResponse>;
export function handleClaimsRoute(svc: RecordsService, limits: Limiters, req: PlainRequest): Promise<PlainResponse>;
```

Records route, in order:

1. Not POST: 405 with `{ message: "Please use the address form." }` (01:13.1).
2. Rate limits (section 10): 429 with the message.
3. Body over `MAX_BODY_BYTES`, not JSON, not an object with exactly one key `address` whose value is a string: 400 with `{ message: <the 01:1.2 message> }` (01:1.3).
4. Clean the address (01:1.1). Empty or longer than `MAX_ADDRESS_CHARS`: 200 with `{ state: 'refused', message }` (01:1.2).
5. `svc.lookup(address)`: 200 with the `RecordsResponse`.
6. Any thrown error: 500 with `{ message: "The records could not be read. Please try again." }` (01:13.1), and a log event with kind "error" only (01:13.8).

Claims route: the same steps with the claims limiter, the body `{ zip5 }` with exactly five digits (01:10.11), and `svc.claims(zip5)`. It has no instance cap, because requirement 17 sets that cap for records lookups only.

Neither route reads a query string, and neither sets a cookie (01:1.6, 01:16.4). The Next.js files read `await request.text()` and the headers, call the handler, and return `Response.json(json, { status })`.

## 12. Classification and template lines

### 12.1 Classification (`classify/*.ts`)

| Source | Finding | Quiet room | Letter fact | Criteria |
|---|---|---|---|---|
| Flood | some feature has `SFHA_TF` "T" | features, none "T"; or no feature ("no data") | none | 01:3.4 to 01:3.7 |
| NRI | one per hazard rated "Very High" or "Relatively High" | one per other hazard, rating as recorded | none | 01:4.3 to 01:4.5 |
| Disasters | never | distinct count and the latest declaration's date and title; or "no data" | the distinct list and counts by type, when the count is at least 1 | 01:5.3 to 01:5.6 |
| NY inventory | most serious used category is lead, galvanized requiring replacement or unknown | non-lead, no service, or no match | none | 01:6.5 to 01:6.10 |
| Water | never | never | the likely system or systems; or "water-system-unknown" when a service line finding exists and no system is known | 01:8.2 to 01:8.7 |
| Radon | `RadonZone` 1 | 2 or 3; or "no data" | none | 01:9.2 to 01:9.4 |
| Claims | never | never | count and years, or count with years incomplete | 01:10.3 to 01:10.7 |

`floodInsuranceStatement` is set by `classify/flood.ts` from the same test as the flood finding (H7). A failed or skipped flood source gives `false`.

### 12.2 Template lines (`templates.ts`)

`{x}` is a value from the item's `record`. `{scope}` is the scope word from section 6, for example "this parish". Every line goes through `finalizeLine` (section 13) before it is stored. Exact wording:

| Item | Template |
|---|---|
| Flood finding | "The FEMA flood map puts this address in flood zone {FLD_ZONE}, a special flood hazard area." Then, if set, "Zone subtype: {ZONE_SUBTY}." |
| Flood quiet | "The FEMA flood map puts this address in flood zone {FLD_ZONE}, outside the special flood hazard area." Then, if set, "Zone subtype: {ZONE_SUBTY}." |
| Flood insurance line (page, H7) | "A federally backed mortgage for a building in a special flood hazard area requires flood insurance." |
| Hazard finding | "The FEMA National Risk Index ({NRI_VER}) rates this census tract {rating} for {hazard name}." |
| Hazard quiet | "The FEMA National Risk Index ({NRI_VER}) lists {hazard name} for this census tract as: {rating}." |
| Disaster quiet | "FEMA lists {count} federal disaster declarations for {scope}. The most recent was declared on {latestDate}: {latestTitle}." With `partial`, "{count}" reads "at least {count}". One declaration reads "1 federal disaster declaration". |
| Disaster letter fact | "FEMA lists {count} federal disaster declarations for {scope}: " then "{n} {incidentType}" for each type, joined by commas, then "." |
| Service line, address, lead | "The New York inventory lists the service line at this address as lead. Customer side: {customer_sl_material}. Public side: {current_public_side_sl}. Public side installed: {public date}. Customer side installed: {customer date}." |
| Service line, address, galvanized | The same, with "as galvanized requiring replacement". |
| Service line, address, unknown | "The water system has not yet identified the material of the service line at this address." |
| Service line, address, non-lead | "The New York inventory lists the service line at this address as non-lead." For a copper or plastic row: "The New York inventory lists the service line at this address as non-lead, recorded as {sl_category}." |
| Service line, address, no service | "The New York inventory lists no service line at this address." |
| Service line, street, lead or galvanized | "The New York inventory has a record for a service line on this street, with no house number. It lists that line as {category}. It may not be the line for this address." |
| Service line, street, unknown | "The New York inventory has a record for a service line on this street, with no house number. The water system has not yet identified that line's material. It may not be the line for this address." |
| Service line, street, non-lead or no service | "The New York inventory has a record for a service line on this street, with no house number. It lists that line as {category}. It may not be the line for this address." |
| More than one row used | The line above, then "The inventory has {rows} records for it." |
| Water, one system | "{PWS_Name} ({PWSID}) is the water system that likely serves this address, by EPA's service area map." With "Modeled": "EPA modeled this boundary." |
| Water, several | "These are the water systems that likely serve this address, by EPA's service area map: {PWS_Name} ({PWSID}), ..." |
| Water unknown (01:8.7) | "The inventory does not name the water system. It lists the locality as {locality}." |
| Radon finding | "EPA's radon map predicts zone 1 for {scope}, the zone with the highest predicted indoor radon levels. EPA advises testing every home for radon." |
| Radon quiet | "EPA's radon map predicts zone {RadonZone} for {scope}. EPA advises testing every home for radon." |
| Claims, complete | "FEMA lists {count} flood insurance claims in this ZIP code, in {yearCount} years from {firstYear} to {lastYear}." One claim reads "1 flood insurance claim ... in {year}." |
| Claims, incomplete | "FEMA lists {count} flood insurance claims in this ZIP code. The years of loss could not all be read in time." |
| Quiet house | "No high ratings on these records." |

Rules for these lines:

- Dates are shown as recorded and reduced to YYYY-MM-DD (`declarationDate` "2026-01-24T00:00:00.000Z" shows as "2026-01-24"). Installation dates go through `installDate` (section 7.3).
- Counts above 999 use thousands separators ("1,183"), which H5 normalization removes before comparing.
- Street-level lines carry no number at all, so they cannot contain the visitor's house number (H3).
- Unknown lines quote no recorded material and no `sl_category`, because those fields can say "Lead" (for example "Unknown - Lead Status Unknown") (H2).
- "every home" in the radon lines is EPA's advice in general. It is not one of the H1 phrases.

### 12.3 Messages (`messages.ts`)

`messages.ts` holds, as constants, every message in 01:13.1 to 01:13.4 and 01:13.9 (including the 405 and 500 route messages), the 01:1.2 message, and the 429 messages in 01:17.3 and 01:17.4 (with `{n}`). `messageFor(source, kind, scopeWord)` applies 01:13.5 ("The other records are below.") and 01:13.6 (the scope word in place of "this county").

## 13. Honesty: where each rule is enforced (`honesty.ts`)

```ts
export const BANNED_WORDS: RegExp;       // \b(safe|safely|safety)\b|risk-free|no risk, case-insensitive (H4)
export const BUILDING_PHRASES: RegExp;   // your house|your home|your building|this house|this home|this building (H1)
export function cleanValue(v: string): string;   // all Unicode dashes (U+2010-2015, U+2212, U+FE58, U+FE63, U+FF0D) to "-", Cf format characters removed, emoji removed
export function numbersAndDates(text: string): Set<string>;  // H5 tokens
export function recordTokens(record: RecordFields): Set<string>;
export function finalizeLine(source: RecordSourceId, scope: Scope, line: string, record: RecordFields): string;
```

`finalizeLine` runs on every template line:

1. Recorded values were already passed through `cleanValue` when the template was filled (copy.md).
2. If the line contains a banned word (H4), or a building phrase when `scope` is not "address" or "point" (H1), or, for the water source, lacks "likely serve" (H9), or contains any Unicode dash other than U+002D (U+2010 to U+2015, U+2212, U+FE58, U+FE63, U+FF0D) or any Cf format character, the line is replaced by the source's fallback line, "The source record is linked below.", and a log event of kind "honesty-fallback" is written. Recorded values are the only way this can happen, because the template text itself passes these checks (P01.18).
3. If `numbersAndDates(line)` is not a subset of `recordTokens(record)` (H5), the same fallback is used. Template code puts every derived number in `record`, so this is a guard against a template bug, and P01.20 tests it.

`numbersAndDates` extracts, from text that is not part of a longer word (so "LA1071009" gives nothing): full dates in ISO form or written out ("January 24, 2026" gives "2026-01-24"), month and year ("December 2025" gives "2025-12"), plain numbers with thousands separators removed ("1,183" gives "1183"), decimals and percentages. `recordTokens` applies the same extraction to every string value and adds every number value. Spec 03 reuses both for the check on model text.

| Rule | Enforced in | Tested by |
|---|---|---|
| H1 tract, county, point | `templates.ts` scope words; `scopeWordFor` (section 6); `finalizeLine` step 2 | P01.18, P01.26, 01:2.8 and 01:5.3 examples |
| H2 unknown lines | `templates.ts` unknown lines quote no material | P01.19 |
| H3 street-level | `matchKind` (7.2); service line selection (01:6.5, 01:6.6); street-level lines have no numbers | P01.6, P01.7, P01.19 |
| H4 never safe | `finalizeLine` step 2; `quietHouseLine` in `bundle.ts`; `checked` list | P01.18, P01.23 |
| H5 numbers and dates | `record` holds every number a line states; `finalizeLine` step 3; `numbersAndDates` shared with spec 03 | P01.20 |
| H6 source links | `HttpsUrl` type; `assembleBundle` checks every item has a link | P01.21 |
| H7 flood insurance | `classify/flood.ts` sets `floodInsuranceStatement` | P01.12 |
| H8 no personal data | `LogEvent` has no free text; URLs never in errors; hashed cache and limiter keys; salt never leaves `limiter.ts` | P01.17, P01.22, P01.25 |
| H9 likely water system | water templates; `finalizeLine` step 2 for the water source | P01.15 |

## 14. Logging (`log.ts`)

`consoleLogger.log(e)` writes one line of JSON with exactly the `LogEvent` keys. `service.ts` logs one event per source call with `source`, `kind`, `status`, `durationMs`, and `tract` or `countyFips` where the source is keyed by them. Sources keyed by the point, the address or ZIP5 log neither (01:16.2). Errors are logged by kind, never by message, because a thrown error's message can hold a URL (01:16.3).

## 15. Testing

### 15.1 Tools and rules

Vitest and fast-check, run with `npm test`. The root `vitest.config.ts` already includes `packages/*/src/**/*.test.ts`. Spec 01 adds `packages/*/test/**/*.test.ts`. Every test name starts with its id (testing.md). The no-network setup file stays in force, and `FakeHttp` throws on any unscripted URL.

### 15.2 Fixtures

Recorded once from the real API, then committed. No real New York house number, street or coordinates is ever written to disk: the recorder (`scripts/record-fixtures.ts`) edits every New York inventory row and every New York geocoder response in memory with `scripts/lib/ny-redact.ts`, checks the result, and only then writes the file. Inventory rows are picked by `sl_category` and `locality`, never by an address. Cases marked "edited" or "synthetic" say so in the file name.

| File | Content |
|---|---|
| `geocoder/perdido.json` | recorded, with the Counties layer |
| `geocoder/no-match.json` | recorded, for a nonsense address |
| `geocoder/edited-16-example-ave-ny-delaware-park-point.json` | recorded for Buffalo City Hall (a public address, never a home), edited in memory: house part "16 EXAMPLE AVE", coordinates the Delaware Park point, ZIP, tract and county kept (they are Buffalo City Hall's) |
| `nfhl/perdido.json` | recorded: zone X, levee subtype, `SFHA_TF` "F" |
| `nfhl/eff-date-error.json` | recorded: the HTTP 200 body with the `error` object (verified.md Part 1) |
| `nfhl/empty-open-water-gulf-of-mexico.json` | recorded at a made-up point in open water, about 25 N, 90 W, far offshore |
| `nfhl/sfha-public-land-barataria-preserve.json` | recorded at a made-up point on public land, swamp in the Barataria Preserve of Jean Lafitte National Historical Park, Jefferson Parish, Louisiana: zone AE, `SFHA_TF` "T", `DFIRM_ID` "22051C". Task 2.3 renamed it: the first pick, in the Bonnet Carre Spillway, returned no feature, and a second, open water on Lake Pontchartrain, returned `SFHA_TF` "F" |
| `nri/perdido-tract.json` | recorded, tract 22071013400 |
| `nri/empty.json` | recorded, for a tract id that does not exist |
| `disasters/orleans-page-1.json` | recorded, the first 1000 rows (39 rows) |
| `disasters/synthetic-empty.json` | synthetic: `metadata.count` 0 |
| `nylsl/edited-address-lead.json` | a lead row picked by `sl_category` and `locality`, edited in memory: house part "16 EXAMPLE AVE", coordinates the Delaware Park point, ZIP replaced by "14202", recorded installation dates replaced by "1950-01-01", `customer_sl_installation` "0" kept, a non-blank `note` replaced by "Locid: 00000", fields other than data.md source 5's, `state` and `location` dropped |
| `nylsl/edited-street-level.json` | a street-only row, edited in memory: street "EXAMPLE AVE" |
| `nylsl/edited-unknown.json`, `nylsl/edited-copper.json` | rows picked and edited in memory the same way |
| `nylsl/metadata.json` | recorded `api/views/j63k-4n92.json`, trimmed to `name` and `rowsUpdatedAt` |
| `water/perdido.json` | recorded: LA1071009 |
| `water/none-open-water-gulf-of-mexico.json` | recorded at the same open-water point |
| `water/synthetic-overlap.json` | two recorded features joined into one response |
| `radon/orleans-perdido.json` | recorded at the Perdido St point: zone 3 |
| `radon/zone-1-public-land-delaware-park-buffalo.json` | recorded at the Delaware Park point, -78.858, 42.936, inside Delaware Park, Buffalo, on the Meadow golf course (public land, no building within 100 m): Erie County, zone 1. Re-recorded on 2026-11-20 after the point moved off Delaware Avenue |
| `radon/leading-zero-public-land-bushnell-park-hartford.json` | recorded at a made-up point in Bushnell Park, Hartford (public land): `CountyFIPS` "9003", zone 3 (verified.md Part 5) |
| `claims/70112-page-1.json`, `claims/70112-page-2.json` | recorded: 1000 and 183 `yearOfLoss` rows |
| `claims/zero.json` | recorded for a ZIP with no claims |

Made-up points (approved for requirements rev 0.4):

- Each is open water or public land, never a building.
- Each file name says what the point is.
- `fixtures/README.md` has one line per made-up point: the coordinates, what the point is, and why it was chosen. The recording task writes those lines.
- `scripts/check-fixture.ts` today accepts only `.json` files under `fixtures/`. A task (tasks.md, task 2.1) lets it accept `fixtures/README.md`, test first, before the README is written.

The fixture-check hook and `npm run check:fixtures` cover the address part. A test checks that every coordinate pair in the fixtures is either the Perdido St point or one of the points listed in `fixtures/README.md`.

### 15.3 Generators (`test/arbitraries.ts`)

- `arbCategoryText`: an observed spelling from 01:7.3, with random case and random spaces, digits and punctuation inserted.
- `arbAnyText`: `fc.string()` mixed with full Unicode strings, emoji, dashes and the H4 words.
- `arbHousePart`: a house number (digits, optional letter or "-digits"), a street core from `EXAMPLE`-style words, a suffix, an optional direction.
- `arbRatings`: a record of the 18 `_RISKR` fields drawn from the observed ratings plus `arbAnyText`.
- `arbDeclarations`: rows with `disasterNumber` from a small pool (to force duplicates), random types, titles and ISO dates.
- `arbSourceScript`: for each source, a latency from 0 to 15 seconds and an outcome: a fixture, HTTP 500, HTTP 200 with an `error` body, or a network error.
- `arbRequests`: a list of `{ atMs, route, ip }` with IPs from a small pool, times over several minutes, and `X-Forwarded-For` values with 0 to 3 entries.
- `arbBundleInputs`: parsed results for every source, built from the generators above, including recorded string fields drawn from `arbAnyText`.

### 15.4 How each property is tested

All property tests live in `packages/records/test/` and are named `P01.<n>: ...`. Time-based properties use `FakeClock` and `FakeHttp`.

| Id | Module under test | Generator | Assertion |
|---|---|---|---|
| P01.1 | `normalizeCategory` | `fc.option(arbAnyText)` | result is one of the five categories |
| P01.2 | `normalizeCategory` | `arbCategoryText` | equals the table's category for the base spelling |
| P01.3 | `normalizeCategory` | `arbAnyText` filtered by `letterFold` | non-lead only for the three folds; no service only for the three folds |
| P01.4 | `normalizeCategory` | each of the five labels, with random case | returns itself |
| P01.5 | `matchKind` | `arbHousePart`, then case, spacing, periods, suffix and direction spelling and a "; TOWN, NY ZIP" tail varied on the row side | "address" |
| P01.6 | `matchKind` | `arbHousePart` and a second, different house number | never "address"; a row with any house number is never "street" |
| P01.7 | `classify/service-line.ts` | lists of rows of mixed match kinds and categories, shuffled | street rows used only without address rows; reported category is the first in `SEVERITY` among used rows; row count correct |
| P01.8 | `installDate` | `fc.oneof` of valid YYYY-MM-DD dates, valid M/D/YYYY dates, four-character values in and out of range, "0", "", "NULL", "null", "TRUE", the T form and `arbAnyText` | the result is the date as written, the M/D/YYYY date as YYYY-MM-DD, the year, or "no date recorded", each only with a year from 1800 to `currentYear`, never "0" |
| P01.9 | `nylsl.buildUrl` and `soql.ts` | `arbAnyText` as the house part | every address-derived value in the decoded `$where` sits inside a literal; `readLiteral(quoteLiteral(s)) === s` |
| P01.10 | `classify/hazards.ts` | `arbRatings` | 18 items with distinct hazard codes; finding if and only if "Very High" or "Relatively High" |
| P01.11 | `classify/disasters.ts` | `arbDeclarations`, shuffled | distinct count; counts by type sum to it; quiet room date and title are those of the max `declarationDate`; no finding of any kind from this source |
| P01.12 | `classify/flood.ts` | lists of 0 to 4 features with random `SFHA_TF` among "T", "F", "", other text | flag and finding both true if and only if some "T" |
| P01.13 | `classify/radon.ts` | `fc.oneof` of 1, 2, 3, other numbers, strings, null | finding for 1, quiet with the zone for 2 and 3, "no data" otherwise; every line contains "EPA advises testing every home for radon" |
| P01.14 | `classify/claims.ts` | arrays of years from 1970 to 2026, and a `metadata.count` at or above the array length | sorted and distinct; counts sum to rows read; `years` is null when rows read is less than the count |
| P01.15 | `classify/water.ts` | 0 to 4 features, names from `arbAnyText` | every system listed; no line without "likely serve" survives `finalizeLine` |
| P01.16 | `service.lookup` | `arbSourceScript` | one result per record source; the bundle resolves by `t0 + 9 s` on the fake clock; no step-3 call past its end; `lookup` does not wait for source 8; no source 8 call past 10 s; `FakeHttp.calls` has at most two calls per URL |
| P01.17 | `MemoryCache` | sequences of `get`, `set` and clock advances, with keys from a small pool | served if and only if younger than 24 h; failed results never stored (through `service`); size never above 500; the evicted key is the oldest; no stored key contains the address, house part, ZIP5 or coordinates as text |
| P01.18 | `assembleBundle` | `arbBundleInputs` with `arbAnyText` in recorded fields | no line or message matches `BANNED_WORDS`, an em or en dash or an emoji; lines from tract, county, zip and water scopes do not match `BUILDING_PHRASES` |
| P01.19 | `templates.ts` via `classify/service-line.ts` | rows of each category and match kind; copper and plastic in random case | unknown lines contain "has not yet identified" and no "safe", "lead-free" or "non-lead"; street lines contain "this street", no "your", no digits; copper and plastic lines contain the recorded word exactly |
| P01.20 | `assembleBundle` | `arbBundleInputs` | `numbersAndDates(line)` is a subset of `recordTokens(record)` for every item |
| P01.21 | `assembleBundle` | `arbBundleInputs` | every item's link starts with "https://"; `checked` names each of the seven record sources once |
| P01.22 | `handleRecordsRoute` and `service` with `CaptureLogger` | an address from `arbHousePart` plus a city and ZIP, a random IP, `arbSourceScript` | the captured text contains no token of the address longer than 2 characters, no ZIP5, no coordinate digits, no IP and no client key; every event's keys are a subset of `LogEvent`'s |
| P01.23 | `assembleBundle` | `arbBundleInputs` with no finding | `quietHouseLine` is the exact text and `checked` is complete |
| P01.24 | `service.lookup`, `service.claims`, `loadClaimsForLetter` | a source 8 latency from 0 to 15 s, a claims request time, an App answer time | the bundle holds the final facts or "pending"; `claims` returns the same result, or a timeout by 10 s after the call started; `FakeHttp.calls` shows one source 8 call while one is running; the App result is the claims if the answer came by 12 s, else the timeout message, and does not change later |
| P01.25 | `handleRecordsRoute`, `handleClaimsRoute`, `FixedWindowLimiter`, `clientIp` | `arbRequests` | at most `RECORDS_PER_CLIENT` and `CLAIMS_PER_CLIENT` served per key per window; at most `RECORDS_PER_INSTANCE` records requests served per instance window; refusals call no source and carry the right message; `<n>` equals the time left, rounded up, at least 1; windows are fixed; the IP used is the last header entry or "no-forwarded-for"; the limiter's map holds no expired key after a `hit` |
| P01.26 | `scopeWordFor`, `templates.ts`, `messageFor` | `fc.oneof` of the observed names in 01:2.8, random words followed by "County", "Parish", "Borough" or "City" in random case, `arbAnyText`, empty and missing names | the scope word follows the last word as 01:2.8 says; every disaster and radon line and every county message contains that scope word and none of the other four |

The example tests listed at the end of requirements.md use the fixtures in section 15.2 directly.

## 16. Decisions from the 0.1 open questions

1. TypeScript 7 with Next.js 15: decision 6 in section 1.
2. Scope word: from the county name's last word, "this area" for other endings (requirements 01:2.8).
3. County name: in 01:2.2.
4. Made-up points: accepted on open water or public land, named in the file name and listed in `fixtures/README.md` (section 15.2).
5. The 405 and 500 messages: in 01:13.1.

## 18. The same service in the browser (requirement 18)

`createRecordsService(deps)` takes the same `ServiceDeps` in both places. Nothing in `packages/records/src` imports `node:*`, so the page can bundle it. What changes:

| Part | Server version | Browser version |
|---|---|---|
| HTTP client | `fetchHttpClient(userAgent)` in `http.ts` | `browserHttpClient()` in `packages/web/src/direct/http.ts`: geocoder URLs go to `jsonpGet`, every other URL to `fetch` with `credentials: 'omit'` and `referrerPolicy: 'no-referrer'` |
| Geocoder | `format=json` | the same URL with `format=jsonp&callback=<name>`, loaded by a script tag |
| Cache | `MemoryCache` in module scope on the server | `MemoryCache` in module scope in the page |
| Logger | `consoleLogger` | `silentLogger`, which writes nothing (01:18.7) |
| Rate limits | requirement 17 | none (01:18.5) |
| Salt | 16 random bytes at process start | not used |

`jsonpGet(url, signal, doc)` in `packages/web/src/direct/jsonp.ts`:

1. Makes a callback name `whth_<16 random hex digits>` and sets `url`'s `format=jsonp` and `callback=<name>`.
2. Defines `window[name]` to take one argument. An object resolves the call with `{ status: 200, json }`. Anything else rejects with `NetworkError`.
3. Adds a script tag with that `src`, `async`, and `referrerPolicy = 'no-referrer'`. A script `error` event rejects with `NetworkError`.
4. On abort, resolve, or reject, it removes the tag and replaces `window[name]` with a no-op that is then deleted, so a late reply does nothing (P01.28).

`doc` is a parameter, so tests pass a fake document and never load a script.

`sha256.ts` exports `sha256Hex(bytes: Uint8Array): string`, a plain implementation of FIPS 180-4. P01.17 already checks key shape. An example test checks it against `node:crypto` on the test side only.

The page picks the version at build time: `WHTH_MODE=direct` builds the static site, which calls `createRecordsService` in the page; any other value builds the server version, which posts to the routes. Spec 02 holds that switch.

## 17. Later-work notes

Not built in spec 01.

1. Connecticut disasters: the Census geocoder's 2020 vintage may return the former county for a Connecticut address, which OpenFEMA uses. Verify that against the live geocoder before relying on it.
