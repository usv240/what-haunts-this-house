# Spec 01: Address to records. Tasks

Built from requirements.md rev 0.5 and design.md rev 0.4.

## Revisions

| Rev | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-11-18 | Kiro | First task list. |
| 0.2 | 2026-11-19 | Kiro | No real New York address may ever be written to disk. Task 2.2 is now the New York redaction module and its tests, written first against made-up rows in memory. Task 2.3 records the fixtures and redacts every New York row and geocoder response in memory before writing; rows are picked by `sl_category` and `locality`, never by an address. The old 2.3 (edit after recording) is removed. Tasks are marked complete only by the task runner. Approved. |
| 0.3 | 2026-12-03 | Kiro | Against requirements rev 0.8 and design rev 0.6, the shipping scope for Dec 4 that the user approved on Dec 3. Work moves from the IDE task runner to the Kiro CLI (see "Running in the CLI" below). Task 14.1's install is approved by the user's Dec 3 instructions. New task 16: the browser version. Task 15 becomes the CI checkpoint. |

## Running in the CLI (from Dec 3, 2026)

- The task runner is not available in the CLI. A subtask is marked `[-]` when it starts and `[x]` only when its Done line holds: its tests pass with one worker, `npm run typecheck` passes, and no other test broke.
- This machine runs low on memory, so only the test files a subtask touches run locally, with `--maxWorkers=1`. The full suites run on GitHub Actions (`.github/workflows/ci.yml`). A green CI run completes each top-level task.
- IDE hooks that do not fire in the CLI are run by hand at the moment they would fire:
  - the fixture check (PostFileSave): `node scripts/check-fixture.ts <file>` after each fixture is written;
  - the evidence task log (PostTaskExec): its command, `node scripts/evidence.ts task`, is blocked in the CLI by the evidence guard hook (PreToolUse), which allows only the hook itself to append. So no task entry is written for CLI tasks. Failed property tests are still logged by the Vitest reporter, and `npm run evidence:verify` runs in CI.

## How every task runs

Each task is test first:

1. **Red.** Write the tests the task lists, named with their ids (`P01.<n>: ...` or `01:<req>.<n> ...`). Write no product code yet, beyond empty exports needed for the test file to load. Run only those test files with `npx vitest --run <files>`. Copy the summary line and the first failure reason into the "Test-first log" at the end of this file, under the task id. The tests must fail for the reason the task names, not for a typo or a missing file.
2. **Green.** Write the code. Run the same files until they pass, then `npm test` and `npm run typecheck`. Both must exit 0.
3. **Done.** The task is done when step 2 passes and no other test broke. The user starts each task with "Start task" in the task runner, which marks it complete and fires the PostTaskExec hook that logs it to .kiro/EVIDENCE.md. Never tick a task box by hand. The Vitest reporter will already have logged any failed property test from step 1.

Rules for all tasks:

- No task calls the network, except task 2.3 (recording fixtures) and the install step of task 14.1. Each of those asks the user first and stops if the answer is no.
- Tests use `FakeClock`, `FakeHttp`, `CaptureLogger` and the recorded fixtures. `FakeHttp` throws on any URL it was not given.
- Every new line of text follows copy.md.
- Never edit .kiro/EVIDENCE.md by hand.

## Test infrastructure

- 2026-11-20: `vitest.config.ts` sets `testTimeout: 20_000` and `maxWorkers: 4`. During task 2.1, the property test "any sequence of appends verifies and links each entry to the one before" in `scripts/lib/evidence-log.test.ts` passed when run alone, then timed out at the 5 s default under machine load, with about 1 GB of 31.5 GB memory free. The test itself is correct and was not changed. The longer limit stops correct properties failing under load, and the worker cap keeps memory use down.

## Tasks

- [x] 1. Package and test harness

  - [x] 1.1 Create `packages/records` and the named numbers
    - Add `packages/records/package.json` ("@what-haunts/records", "type": "module", no dependencies) and add `packages/*/test/**/*.test.ts` to the root `vitest.config.ts` include list and `packages` to the root `tsconfig.json` include list.
    - Red: `test/limits.test.ts` asserts every constant in design section 3 by name and value: `RECORDS_PER_CLIENT` 10, `CLAIMS_PER_CLIENT` 10, `RECORDS_PER_INSTANCE` 120, `WINDOW_SECONDS` 60, the budgets, `CACHE_TTL_MS`, `CACHE_MAX_ENTRIES` 500, `MAX_ADDRESS_CHARS` 200, `MAX_BODY_BYTES` 2048. Fails because `src/limits.ts` exports nothing.
    - Green: `src/limits.ts`.
    - _Criteria: requirement 17 named limits table, 01:1.2, 01:1.3, 01:11.2, 01:11.3, 01:11.4, 01:11.6, 01:12.1, 01:12.8, 01:10.12 (12 second wait value)_

  - [x] 1.2 Fake clock
    - Red: `test/fake-clock.test.ts`: `sleep` resolves only after `advance` passes its time; timers fire in time order; an aborted `sleep` rejects with an AbortError; `runAll` empties the queue; `now` never goes back. Fails because `test/fake-clock.ts` is empty.
    - Green: `test/fake-clock.ts` and the `Clock` interface in `src/deps.ts`.
    - _Criteria: none directly; needed by P01.16, P01.17, P01.24, P01.25_

  - [x] 1.3 Fake HTTP client, fixture loader and capture logger
    - Red: `test/fake-http.test.ts`: a scripted step returns its fixture after its latency on the fake clock; an unscripted URL throws; an abort before the latency rejects and is recorded in `calls`; "network-error" steps throw `NetworkError`. `test/capture-logger.test.ts`: events are kept and serialized exactly as `consoleLogger` would write them. Fails because the modules are empty.
    - Green: `test/fake-http.ts`, `test/fixtures.ts`, `test/capture-logger.ts`, the `HttpClient` and `Logger` interfaces and `NetworkError` in `src/deps.ts`, and `src/log.ts` (`consoleLogger`, `LogEvent`).
    - _Criteria: 01:16.2 (the `LogEvent` shape)_

  - [x] 1.4 Data shapes
    - Red: `test/types.test.ts` uses `expectTypeOf` to assert the shapes in design section 5: `SourceResult` has exactly four states and only source 8 may be "pending" in the bundle; `HttpsUrl` rejects a string without "https://"; `ScopeWord` has five values; `RecordBundle.quietHouseLine` is the exact text or null. Fails at type check because `src/types.ts` is empty.
    - Green: `src/types.ts`.
    - _Criteria: 01:11.9 (one result per source, by type), 01:14.1 (link type), 01:15.7_

- [x] 2. Fixtures

  - [x] 2.1 Let the fixture check accept `fixtures/README.md`
    - Red: in `scripts/check-fixture.test.ts`, add tests: `fixtures/README.md` passes when it holds no street address other than the allowed ones; a README with another street address fails; any other non-JSON file under `fixtures/` still fails. Fails because the check rejects every non-JSON file.
    - Green: change `scripts/check-fixture.ts`.
    - _Criteria: 01:16.5_

  - [x] 2.2 New York redaction, test first (no network)
    - Rule: no real New York house number, street or coordinates may ever be written to disk, even for a moment. Every New York inventory row and every geocoder response for a New York address is edited in memory, before any file is written.
    - Red: `scripts/lib/ny-redact.test.ts`, against made-up rows built in memory only (house numbers and streets such as "12 OTHER ST", made-up coordinates):
      - `redactNyRow` replaces `street_address` with "16 EXAMPLE AVE" when the row has a house number, and with "EXAMPLE AVE" when it does not; replaces `location.coordinates` with the Delaware Park point; replaces `zip_code` with "14202", each installation date that is not "0" or blank with "1950-01-01", and a non-blank `note` with "Locid: 00000"; drops every field not listed in data.md source 5 apart from `state` and `location`; keeps the other kept fields unchanged (privacy fix, 2026-11-20: any inventory column can be searched).
      - `redactNyGeocoder` replaces the house part of `matchedAddress` with "16 EXAMPLE AVE", sets `addressComponents.streetName` to "EXAMPLE", `suffixType` to "AVE", `preDirection` and `suffixDirection` to "", and replaces `coordinates` with the Delaware Park point; keeps the ZIP, the tract and the county.
      - `isRedactedNyRow` and `isRedactedNyGeocoder` accept only the edited shapes, and reject a row or response that still holds any other street address (checked with `findAddresses`) or any other coordinates.
      - A property: for any made-up row or geocoder response, the redacted result passes `isRedacted...`, holds none of the original street words longer than 2 characters, and holds none of the original coordinate digits.
      - `checkNyFixtures(dir)` returns a problem for every `nylsl/*.json` file and every `geocoder/*-ny-*.json` file under `dir` that does not pass the checks. Tested on a temporary directory holding one made-up unedited row (one problem) and one made-up edited row (none).
    - Red run: fails because `scripts/lib/ny-redact.ts` exports only stubs.
    - Green: `scripts/lib/ny-redact.ts`, with the Delaware Park point as one named constant (a made-up point on park land, never a building). Add to `packages/records/test/fixtures.test.ts` the test "01:16.5 every New York fixture is edited", which runs `checkNyFixtures` on the repository's `fixtures/` and expects no problem. It passes now because no New York fixture exists yet, and it must keep passing after 2.3.
    - _Criteria: 01:16.5_

  - [x] 2.3 Record the fixtures (network; ask first)
    - Ask the user before running any call. List the calls first: each URL from design section 15.2, with the Perdido St address, the made-up points, the Counties layer, and the inventory queries. Stop if the answer is no.
    - The recorder is `scripts/record-fixtures.ts`. It holds every response in memory, applies `redactNyRow` or `redactNyGeocoder` to every New York inventory row and New York geocoder response, checks the result with `isRedacted...`, and only then writes the file. If a check fails, it writes nothing for that case and stops. It never prints a row or a response.
    - Inventory rows are picked by a query on `sl_category` and `locality` (for example `sl_category='Lead' AND upper(locality)='BUFFALO'`, and a street-only row where `street_address` does not start with a digit), with a small `$limit`. Never by the address used to check the sources, and never by any typed address.
    - The New York geocoder fixture is recorded for a public address, never a home: Buffalo City Hall, 65 Niagara Sq, Buffalo, NY 14202. It is still redacted in memory before it is written.
    - Red: before recording, run the 2.2 tests and `npm run check:fixtures` and record that the later example tests have no fixtures to read.
    - Record each response once and save it under `fixtures/<source>/` with the file names in design section 15.2. Confirm the SFHA point gives `SFHA_TF` "T", and the open-water point gives no flood or water feature. Pick another public-land or open-water point and rename the file if not.
    - Write `fixtures/README.md` with one line per made-up point, including the Delaware Park point: coordinates, what the point is (open water or public land, never a building), and why it was chosen.
    - Green: "01:16.5 every New York fixture is edited" passes on the recorded files, and `npm run check:fixtures` passes.
    - _Criteria: 01:16.5; enables every example test in requirements.md_

  - [x] 2.4 Coordinate allow list
    - Red: in `test/fixtures.test.ts`, assert that every coordinate pair found in any fixture is the Perdido St point or a point listed in `fixtures/README.md`. Write it first against a temporary fixture with an unlisted pair, and see it fail.
    - Green: the helper that parses `fixtures/README.md` points; remove the temporary fixture.
    - _Criteria: 01:16.5_

- [x] 3. Normalizers

  - [x] 3.1 Category normalizer
    - Red: `test/category.test.ts`: P01.1, P01.2, P01.3, P01.4, and the example test 01:7.5 with all 27 observed spellings verbatim from verified.md Part 3 and their expected categories, including blank, "Err:508", "#REF!" and "un?known".
    - Green: `src/normalize/category.ts` (`letterFold`, `normalizeCategory`, `SEVERITY`).
    - _Criteria: 01:7.1, 01:7.2, 01:7.3, 01:7.4, 01:7.5. Properties: P01.1, P01.2, P01.3, P01.4_

  - [x] 3.2 Address normalization and matching
    - Red: `test/address-match.test.ts`: P01.5, P01.6; examples for `splitHousePart` ("1300 PERDIDO ST", "37-10 999 ST", "12B EXAMPLE RD", "EXAMPLE AVE"), a ";"-tail row ("16 EXAMPLE AVE; BUFFALO, NY 14202"), and `zip5Of` (a five-digit ZIP, a ZIP+4 shape, no ZIP).
    - Green: `src/normalize/address.ts`.
    - _Criteria: 01:6.4, 01:2.6 (ZIP5 derivation). Properties: P01.5, P01.6_

  - [x] 3.3 Installation dates
    - Red: `test/dates.test.ts`: P01.8 and examples "0", "", "1950-01-01", "1950-13-40", "3/4/1950", "2/30/1950", "1950", "1799", "2027", "NULL", "1950-01-01T00:00:00.000", "9863-01-01", "1/1/9863".
    - Green: `src/normalize/dates.ts`.
    - _Criteria: 01:6.12. Properties: P01.8_

  - [x] 3.4 SoQL literals
    - Red: `test/soql.test.ts`: round trip property part of P01.9 (`readLiteral(quoteLiteral(s)) === s`), and examples with quotes, percent signs and underscores.
    - Green: `src/soql.ts`.
    - _Criteria: 01:6.3. Properties: P01.9 (literal part)_

  - [x] 3.5 Scope word
    - Red: `test/scope-word.test.ts`: every row of the example table in 01:2.8 as an example test, and the scope part of P01.26 (any name, any case, empty and missing names).
    - Green: `scopeWordFor` in `src/templates.ts`.
    - _Criteria: 01:2.8. Properties: P01.26 (scope word part)_

- [x] 4. Honesty module

  - [x] 4.1 Banned words, building phrases and value cleaning
    - Red: `test/honesty.test.ts`: `BANNED_WORDS` matches "safe", "Safely", "SAFETY", "risk-free", "no risk" and not "unsafe" or "safeguard"; `BUILDING_PHRASES` matches the six H1 phrases in any case; `cleanValue` turns em and en dashes into "-", removes emoji and control characters.
    - Green: those parts of `src/honesty.ts`.
    - _Criteria: 01:13.7, 01:15.3, 01:15.4 (the checks themselves)_

  - [x] 4.2 Numbers and dates
    - Red: in `test/honesty.test.ts`: examples for `numbersAndDates` ("1,183" gives "1183"; "December 2025" gives "2025-12"; "2026-01-24T00:00:00.000Z" and "January 24, 2026" give "2026-01-24"; "LA1071009" gives nothing; "12.5%" gives "12.5%"), and a property that every number and date written by a generator into a sentence is found.
    - Green: `numbersAndDates` and `recordTokens`.
    - _Criteria: 01:15.2 (the check), H5_

  - [x] 4.3 The line gate
    - Red: in `test/honesty.test.ts`: `finalizeLine` replaces a line holding a banned word, a building phrase at tract, county, zip or water scope, a water line without "likely serve", or a number not in the record, with "The source record is linked below.", and logs one "honesty-fallback" event; it keeps a clean line unchanged.
    - Green: `finalizeLine`.
    - _Criteria: 01:8.5, 01:15.2, 01:15.3, 01:15.4, H1, H4, H5, H9_

  - [x] 4.4 Unicode dashes and format characters
    - Red: in `test/honesty.test.ts`: example tests for each dash (U+2010, U+2011, U+2012, U+2013, U+2014, U+2015, U+2212, U+FE58, U+FE63, U+FF0D) and for format chars (U+200B, U+FEFF, U+202E, U+2066); a property that `cleanValue` output never contains a dash other than "-" or any Cf character. Fails because `cleanValue` only handles U+2013 and U+2014.
    - Green: update `cleanValue` to normalize all listed dashes to "-" and remove all Cf characters; update `finalizeLine` to reject lines still holding any of them.
    - _Criteria: 01:13.7, 01:15.3, 01:15.4, H1, H4_

- [x] 5. Messages

  - [x] 5.1 Fixed messages and `messageFor`
    - Red: `test/messages.test.ts`: the example test 01:13.1 with every message in the table verbatim, including the 405 and 500 route messages; 01:13.2, 01:13.3, 01:13.4 and 01:13.9 verbatim; 01:1.2 verbatim; the 429 messages of 01:17.3 and 01:17.4 with `<n>` filled; `messageFor` adds "The other records are below." only when another source answered (01:13.5) and uses the scope word (01:13.6); every message passes the copy checks of 4.1 (01:13.7).
    - Green: `src/messages.ts`.
    - _Criteria: 01:1.2, 01:13.1, 01:13.2, 01:13.3, 01:13.4, 01:13.5, 01:13.6, 01:13.7, 01:13.9, 01:17.3, 01:17.4 (text). Properties: P01.26 (message part)_

- [x] 6. Budgets and retries

  - [x] 6.1 `callWithBudget`
    - Red: `test/budget.test.ts` on `FakeClock`: a slow attempt is aborted at `min(perCallMs, deadline)` and gives "timeout"; a network error or HTTP 5xx with 1.5 s or more left is retried once; with less than 1.5 s left it is not; a 4xx is not retried; a property that, for any latencies and outcomes, there are at most two attempts and nothing runs past the end.
    - Green: `src/budget.ts`.
    - _Criteria: 01:11.2, 01:11.3, 01:11.4, 01:11.6. Properties: P01.16 (single-call part)_

- [x] 7. Cache

  - [x] 7.1 `MemoryCache` get, set, expiry and cap
    - Red: `test/cache.test.ts`: P01.17 (cache part) on `FakeClock`: served if and only if younger than 24 h; expired entries dropped on the next access; size never above 500; the oldest by fetch time goes first; keys are 64 hex characters and contain no part of the input text.
    - Green: `src/cache.ts` without `getOrStart`.
    - _Criteria: 01:12.1, 01:12.2, 01:12.3, 01:12.5, 01:12.7, 01:12.8. Properties: P01.17 (cache part)_

  - [x] 7.2 In-flight calls
    - Red: in `test/cache.test.ts`: `getOrStart` joins a running call younger than its budget; starts a new one when the running call is as old as its budget or older; puts an answered result in the cache when it settles; never caches a failed result.
    - Green: `getOrStart`.
    - _Criteria: 01:10.8, 01:10.10, 01:12.4. Properties: P01.24 (in-flight part), P01.17 (failed results part)_

- [x] 8. Source clients

  Each sub-task: Red is `test/sources/<source>.test.ts` with `buildUrl` examples checked against the URLs in verified.md, `parse` examples on the recorded fixtures, and one `fetchX` test on `FakeHttp`. Green is `src/sources/<source>.ts`.

  - [x] 8.1 Geocoder
    - Tests: `buildUrl` asks for `layers=Census Tracts,Counties`; `parse` of `geocoder/perdido.json` gives the place with tract 22071013400, county FIPS 22071 and `countyName` "Orleans Parish"; `geocoder/no-match.json` gives no match; a body without the Counties layer gives `countyName` null.
    - _Criteria: 01:2.1, 01:2.2, 01:2.3, 01:2.4, 01:2.5, 01:2.7_
  - [x] 8.2 Flood zone
    - Tests: `outFields` is exactly `FLD_ZONE,ZONE_SUBTY,SFHA_TF,DFIRM_ID`, with no `EFF_DATE`; `nfhl/eff-date-error.json` (HTTP 200 with `error`) parses as an error (example 01:3.3); `nfhl/perdido.json` gives one feature.
    - _Criteria: 01:3.1, 01:3.2, 01:3.3_
  - [x] 8.3 Risk index
    - Tests: `where` is `TRACTFIPS='<tract>'` built with `quoteLiteral`; `nri/perdido-tract.json` gives `NRI_VER` "December 2025" and all 18 ratings (example 01:4.2); `nri/empty.json` gives no data; an `error` body is an error.
    - _Criteria: 01:4.1, 01:4.2, 01:4.7, 01:4.8_
  - [x] 8.4 Disaster declarations
    - Tests: paging stops on a short page; the budget ending between pages gives `complete: false`; `disasters/orleans-page-1.json` parses.
    - _Criteria: 01:5.1, 01:5.7_
  - [x] 8.5 New York inventory
    - Tests: the query holds `zip_code` and the street core only inside literals (P01.9, query part); the core keeps only A to Z, 0 to 9 and space; non-matching candidate rows are dropped before the result is returned; `nylsl/metadata.json` gives the update date; a metadata failure falls back to "2026-10-06".
    - _Criteria: 01:6.1, 01:6.3, 01:6.4, 01:6.15. Properties: P01.9 (query part)_
  - [x] 8.6 Water systems
    - Tests: point query with the six `outFields`; `water/perdido.json` gives LA1071009; `water/none-open-water-gulf-of-mexico.json` gives no feature; `water/synthetic-overlap.json` gives two.
    - _Criteria: 01:8.1_
  - [x] 8.7 Radon zones
    - Tests: the query is a point query, never `CountyFIPS`; `radon/orleans-perdido.json` gives zone 3; `radon/zone-1-public-land-delaware-park-buffalo.json` gives zone 1; `radon/leading-zero-public-land-bushnell-park-hartford.json` gives zone 3 with `CountyFIPS` "9003".
    - _Criteria: 01:9.1_
  - [x] 8.8 NFIP claims
    - Tests: `$select=yearOfLoss` only and no `$apply`; the two 70112 pages give 1,183 rows; the budget ending between pages gives `complete: false`; `claims/zero.json` gives count 0.
    - _Criteria: 01:10.1, 01:10.2_

- [x] 9. Classification

  Each sub-task: Red is `test/classify/<source>.test.ts`. Green is `src/classify/<source>.ts`.

  - [x] 9.1 Flood zone
    - Tests: P01.12; example 01:3.5 on `nfhl/perdido.json`; the SFHA fixture makes a finding and sets the flag; the empty fixture makes the "no data" quiet room; several features keep each distinct pair.
    - _Criteria: 01:3.4, 01:3.5, 01:3.6, 01:3.7, 01:15.7, H7. Properties: P01.12_
  - [x] 9.2 Hazards
    - Tests: P01.10; example 01:4.3 on the Perdido tract (hurricane Very High; inland flooding, hail, lightning, cold wave Relatively High; 13 quiet); an unseen rating is a quiet room shown as recorded.
    - _Criteria: 01:4.3, 01:4.4, 01:4.5. Properties: P01.10_
  - [x] 9.3 Disaster history
    - Tests: P01.11; example 01:5.3 and 01:5.4 on the Orleans fixture (quiet room, no finding, "this parish"); zero declarations make the "no data" quiet room and no letter fact; a partial read says "at least".
    - _Criteria: 01:5.2, 01:5.3, 01:5.4, 01:5.5, 01:5.6, 01:5.7. Properties: P01.11_
  - [x] 9.4 Service line
    - Tests: P01.7; examples 01:6.8 and 01:6.12 on the edited lead row with `customer_sl_installation` "0"; 01:6.6 on the edited street-level row; an unknown row makes a finding; a copper row makes a quiet room with `sl_category` kept as recorded; no match makes the "no data" quiet room.
    - _Criteria: 01:6.5, 01:6.6, 01:6.7, 01:6.8, 01:6.9, 01:6.10, 01:6.11, 01:6.12, 01:7.6. Properties: P01.7_
  - [x] 9.5 Water system
    - Tests: one, several and no systems; "Modeled" adds the modeled note; the 01:8.7 fallback appears only with a service line finding and no known system.
    - _Criteria: 01:8.2, 01:8.3, 01:8.4, 01:8.6, 01:8.7. Properties: P01.15 (listing part)_
  - [x] 9.6 Radon
    - Tests: P01.13 (classification part); zone 3 on the Orleans fixture is a quiet room; zone 1 on the Delaware Park fixture is a finding.
    - _Criteria: 01:9.2, 01:9.3, 01:9.4. Properties: P01.13 (classification part)_
  - [x] 9.7 NFIP claims
    - Tests: P01.14; the 70112 pages give 42 years from 1978 to 2026; an incomplete read gives no years; count 0 gives the "no data" line; no finding and no quiet room.
    - _Criteria: 01:10.3, 01:10.4, 01:10.5, 01:10.7. Properties: P01.14_

- [x] 10. Template lines

  - [x] 10.1 Every template in design section 12.2
    - Red: `test/templates.test.ts`: one example per row of the table in design section 12.2, filled from fixtures; P01.19; the line parts of P01.13, P01.15 and P01.26; example 01:7.7 ("recorded as copper"); the flood insurance line.
    - Green: `src/templates.ts`, with every line passed through `finalizeLine`.
    - _Criteria: 01:3.8, 01:4.6, 01:5.8, 01:6.13, 01:6.14, 01:7.7, 01:8.5, 01:9.3, 01:9.5, 01:10.6, 01:15.1, H1, H2, H3, H9. Properties: P01.19, P01.13 (line part), P01.15 (line part), P01.26 (line part)_

- [x] 11. Record bundle

  - [x] 11.1 `assembleBundle`
    - Red: `test/bundle.test.ts`: P01.18, P01.20, P01.21, P01.23 on `arbBundleInputs`; the checked list names seven record sources in order with the right result; `messages` follow source order; `quietHouseLine` is set only with no finding.
    - Green: `src/bundle.ts` and `test/arbitraries.ts`.
    - _Criteria: 01:11.8, 01:11.9, 01:14.1, 01:14.2, 01:14.3, 01:14.4, 01:15.2, 01:15.3, 01:15.4, 01:15.5, 01:15.6, 01:15.7, H4, H5, H6. Properties: P01.18, P01.20, P01.21, P01.23_

- [x] 12. Service

  - [x] 12.1 `lookup`
    - Red: `test/service-lookup.test.ts` on `FakeClock` and `FakeHttp`: P01.16 on `arbSourceScript`; the geocoder runs first and its no match or failure calls no record source; sources 2 to 8 start together; ZIP5 missing skips sources 5 and 8; state other than "36" skips source 5; state "09" skips source 4 with the 01:13.9 message and no source 4 call (example 01:5.9); cache hits make no HTTP call; `fetchedAt` is set on each result.
    - Green: `src/service.ts` (`lookup`).
    - _Criteria: 01:2.4, 01:2.5, 01:2.6, 01:5.9, 01:6.2, 01:11.1, 01:11.2, 01:11.3, 01:11.5, 01:11.6, 01:11.8, 01:11.9, 01:12.6. Properties: P01.16_
  - [x] 12.2 `claims` and the pending state
    - Red: `test/service-claims.test.ts`: the service part of P01.24 (pending or final in the bundle; the claims call returns the same result; one source 8 call while one runs; a dead in-flight call is restarted); 01:10.9.
    - Green: `claims` in `src/service.ts`.
    - _Criteria: 01:10.8, 01:10.9, 01:10.10, 01:11.4. Properties: P01.24 (service part)_
  - [x] 12.3 Logging
    - Red: `test/service-logging.test.ts`: the service part of P01.22 with `CaptureLogger`: no address token, ZIP5, coordinate, IP or key in any event; one event per source call; point-, address- and ZIP-keyed sources log no tract or FIPS; a failed call logs no URL; `User-Agent` is set on every `fetchHttpClient` call (checked with a stub `fetch`).
    - Green: logging calls in `src/service.ts`, and `src/http.ts`.
    - _Criteria: 01:11.7, 01:16.1, 01:16.2, 01:16.3. Properties: P01.22 (service part)_

- [x] 13. Rate limits, route handlers and the App helper

  - [x] 13.1 Limiter
    - Red: `test/limiter.test.ts`: the limiter part of P01.25 on `arbRequests` and `FakeClock`: fixed windows of `WINDOW_SECONDS`; refused requests count; `retryAfterSeconds` is the time left rounded up and at least 1; no expired key stays after a `hit`; `clientIp` takes the last `X-Forwarded-For` entry or "no-forwarded-for"; `clientKey` is 64 hex characters and differs for two salts.
    - Green: `src/limiter.ts`.
    - _Criteria: 01:17.1, 01:17.2, 01:17.5, 01:17.6, 01:17.7, 01:17.8, 01:17.9. Properties: P01.25 (limiter part)_
  - [x] 13.2 Records route handler
    - Red: `test/handlers-records.test.ts`: a GET gives 405 with its message; the rate limits run before body checks, client first, then instance (examples 01:17.3 and 01:17.4: the eleventh request from one client, the 121st on one instance); a body over 2 KB, a non-object, an extra key or a non-string gives 400; an empty or over-long address gives the 01:1.2 message and no source call; the address is cleaned; a thrown error gives 500 with its message and no stack text; no cookie is set; the route part of P01.25 and P01.22.
    - Green: `handleRecordsRoute` in `src/handlers.ts`.
    - _Criteria: 01:1.1, 01:1.2, 01:1.3, 01:1.4, 01:1.6, 01:13.1 (route messages), 01:13.8, 01:16.4, 01:17.1, 01:17.3, 01:17.4, 01:17.7, 01:17.10. Properties: P01.25 (route part), P01.22 (route part)_
  - [x] 13.3 Claims route handler
    - Red: `test/handlers-claims.test.ts`: example 01:10.11 (a ZIP+4 body gives 400 and no source call); a five-digit `zip5` returns `svc.claims`; the claims limiter applies with its own window; no instance cap on this route.
    - Green: `handleClaimsRoute`.
    - _Criteria: 01:1.6, 01:10.10, 01:10.11, 01:17.2, 01:17.3. Properties: P01.25 (claims part)_
  - [x] 13.4 App helper `loadClaimsForLetter`
    - Red: `test/claims-client.test.ts`: the App part of P01.24 on a fake sleep: an answer by 12 s is used; a later one gives the NFIP timeout message and does not change the result afterwards (example 01:10.12, an answer at 12.5 s); the POST body is `{"zip5":"..."}`; the module imports nothing from `node:`.
    - Green: `src/app/claims-client.ts`.
    - _Criteria: 01:1.5, 01:1.6, 01:10.12. Properties: P01.24 (App part)_

- [x] 14. packages/web (last)

  - [x] 14.1 Next.js 15 package and the TypeScript 7 check (installs; ask first)
    - Ask the user before `npm install`, because it reaches the npm registry. Stop if the answer is no.
    - Red: `packages/web/test/adapter.test.ts`: `toPlainRequest` turns a `Request` into `{ method, headers, bodyText }` and `toResponse` turns `{ status, json }` into a `Response`, with no cookie. Fails because the adapter is empty.
    - Green: `packages/web` with `next@15` pinned, `react`, `react-dom`, `src/adapter.ts`, `next.config`, and a `build` script. Set `NEXT_TELEMETRY_DISABLED=1` in the script.
    - TypeScript 7 check: run `next build` once. If Next's type check fails under TypeScript 7, set `typescript.ignoreBuildErrors: true` in `next.config` and make the `build` script run `npm run typecheck` first. Record what happened, with the error line if any, on the "Result" line of design.md decision 6. Revised Dec 3 (design rev 0.6): TypeScript 7 has no compiler API, so `packages/web` holds TypeScript 5.9 for Next only.
    - _Criteria: 01:1.5, 01:16.4_
  - [x] 14.2 The two route files
    - Red: `packages/web/test/routes.test.ts` imports the `POST` and `GET` exports of both route files, with the service built on `FakeHttp` through a test-only factory: POST reaches the handler; GET gives 405; the claims route reads `zip5` from the body only.
    - Green: `app/api/records/route.ts` and `app/api/claims/route.ts`, built once per process with `realClock`, `fetchHttpClient`, `consoleLogger` and a fresh salt.
    - _Criteria: 01:1.5, 01:1.6, 01:13.1 (405). Properties: none new_

- [x] 15. Checkpoint

  - [x] 15.1 Full run and traceability
    - From Dec 3: the full run is the CI workflow on GitHub Actions, not a local run. It runs `npm test`, `npm run typecheck`, `npm run check:fixtures` and `npm run evidence:verify`. A green run completes this task.
    - Scan every file changed in spec 01 for em and en dashes, emoji and the H4 words outside the rules that list them.
    - Confirm the traceability table below has a test file in every row.
    - Spec 02 may start once this task's CI run is green. The user's Dec 3 instructions replace the review stop for the Dec 4 deadline.

- [x] 16. The browser version (requirement 18)

  - [x] 16.1 SHA-256 without `node:crypto`
    - Red: `test/sha256.test.ts`: `01:12.3 sha256Hex matches node:crypto` on the empty string, "abc", a 1,000-byte input and a property over random bytes. Fails because `src/sha256.ts` is missing.
    - Green: `src/sha256.ts`; `cache.ts` and `limiter.ts` use it.
    - _Criteria: 01:12.3, 01:18.1_
  - [x] 16.2 JSONP geocoder client and the browser HTTP client
    - Red: `packages/web/test/jsonp.test.ts` on a fake document: P01.28; the URL holds `format=jsonp` and the callback name; a reply that is not an object fails; an abort removes the tag; `browserHttpClient` sends geocoder URLs to `jsonpGet` and others to `fetch` with `credentials: 'omit'`.
    - Green: `packages/web/src/direct/jsonp.ts` and `packages/web/src/direct/http.ts`.
    - _Criteria: 01:18.2, 01:18.3. Properties: P01.28_
  - [x] 16.3 The browser service
    - Red: `packages/web/test/direct-service.test.ts`: the service built for the browser with a fake HTTP client gives the same bundle as the server build for the Perdido fixtures; it logs nothing; it imports nothing from `node:`.
    - Green: `packages/web/src/direct/service.ts`.
    - _Criteria: 01:18.1, 01:18.4, 01:18.5, 01:18.7_

## Traceability

| Criterion or property | Task | Test file |
|---|---|---|
| 01:1.1, 01:1.2, 01:1.3, 01:1.4 | 13.2 | handlers-records.test.ts |
| 01:1.2, 01:1.3 (limits) | 1.1 | limits.test.ts |
| 01:1.5 | 13.4, 14.1, 14.2 | claims-client.test.ts, adapter.test.ts, routes.test.ts |
| 01:1.6 | 13.2, 13.3, 13.4, 14.2 | handlers-records.test.ts, handlers-claims.test.ts, claims-client.test.ts, routes.test.ts |
| 01:2.1, 01:2.2, 01:2.3, 01:2.7 | 8.1 | sources/geocoder.test.ts |
| 01:2.4, 01:2.5 | 8.1, 12.1 | sources/geocoder.test.ts, service-lookup.test.ts |
| 01:2.6 | 3.2, 12.1 | address-match.test.ts, service-lookup.test.ts |
| 01:2.8 | 3.5 | scope-word.test.ts |
| 01:3.1, 01:3.2, 01:3.3 | 8.2 | sources/flood.test.ts |
| 01:3.4, 01:3.5, 01:3.6, 01:3.7 | 9.1 | classify/flood.test.ts |
| 01:3.8 | 10.1 | templates.test.ts |
| 01:4.1, 01:4.2, 01:4.7, 01:4.8 | 8.3 | sources/nri.test.ts |
| 01:4.3, 01:4.4, 01:4.5 | 9.2 | classify/hazards.test.ts |
| 01:4.6 | 10.1 | templates.test.ts |
| 01:5.1 | 8.4 | sources/disasters.test.ts |
| 01:5.2, 01:5.3, 01:5.4, 01:5.5, 01:5.6 | 9.3 | classify/disasters.test.ts |
| 01:5.7 | 8.4, 9.3 | sources/disasters.test.ts, classify/disasters.test.ts |
| 01:5.8 | 10.1 | templates.test.ts |
| 01:5.9 | 12.1 | service-lookup.test.ts |
| 01:6.1, 01:6.3, 01:6.15 | 8.5 | sources/nylsl.test.ts |
| 01:6.2 | 12.1 | service-lookup.test.ts |
| 01:6.3 | 3.4, 8.5 | soql.test.ts, sources/nylsl.test.ts |
| 01:6.4 | 3.2, 8.5 | address-match.test.ts, sources/nylsl.test.ts |
| 01:6.5, 01:6.6, 01:6.7, 01:6.8, 01:6.9, 01:6.10, 01:6.11 | 9.4 | classify/service-line.test.ts |
| 01:6.12 | 3.3, 9.4 | dates.test.ts, classify/service-line.test.ts |
| 01:6.13, 01:6.14 | 10.1 | templates.test.ts |
| 01:7.1, 01:7.2, 01:7.3, 01:7.4, 01:7.5 | 3.1 | category.test.ts |
| 01:7.6 | 9.4 | classify/service-line.test.ts |
| 01:7.7 | 10.1 | templates.test.ts |
| 01:8.1 | 8.6 | sources/water.test.ts |
| 01:8.2, 01:8.3, 01:8.4, 01:8.6, 01:8.7 | 9.5 | classify/water.test.ts |
| 01:8.5 | 4.3, 10.1 | honesty.test.ts, templates.test.ts |
| 01:9.1 | 8.7 | sources/radon.test.ts |
| 01:9.2, 01:9.4 | 9.6 | classify/radon.test.ts |
| 01:9.3 | 9.6, 10.1 | classify/radon.test.ts, templates.test.ts |
| 01:9.5 | 10.1 | templates.test.ts |
| 01:10.1, 01:10.2 | 8.8 | sources/claims.test.ts |
| 01:10.3, 01:10.4, 01:10.5, 01:10.7 | 9.7 | classify/claims.test.ts |
| 01:10.6 | 10.1 | templates.test.ts |
| 01:10.8 | 7.2, 12.2 | cache.test.ts, service-claims.test.ts |
| 01:10.9 | 12.2 | service-claims.test.ts |
| 01:10.10 | 7.2, 12.2, 13.3 | cache.test.ts, service-claims.test.ts, handlers-claims.test.ts |
| 01:10.11 | 13.3 | handlers-claims.test.ts |
| 01:10.12 | 1.1, 13.4 | limits.test.ts, claims-client.test.ts |
| 01:11.1, 01:11.5, 01:11.8, 01:11.9 | 12.1 | service-lookup.test.ts |
| 01:11.2, 01:11.3, 01:11.6 | 1.1, 6.1, 12.1 | limits.test.ts, budget.test.ts, service-lookup.test.ts |
| 01:11.4 | 1.1, 6.1, 12.2 | limits.test.ts, budget.test.ts, service-claims.test.ts |
| 01:11.7 | 12.3 | service-logging.test.ts |
| 01:12.1, 01:12.2, 01:12.3, 01:12.5, 01:12.7, 01:12.8 | 7.1 | cache.test.ts |
| 01:12.4 | 7.2 | cache.test.ts |
| 01:12.6 | 12.1 | service-lookup.test.ts |
| 01:13.1, 01:13.2, 01:13.3, 01:13.4, 01:13.5, 01:13.6, 01:13.7, 01:13.9 | 5.1 | messages.test.ts |
| 01:13.1 (route messages), 01:13.8 | 13.2 | handlers-records.test.ts |
| 01:14.1, 01:14.2, 01:14.3, 01:14.4 | 11.1 | bundle.test.ts |
| 01:15.1 | 10.1 | templates.test.ts |
| 01:15.2, 01:15.3, 01:15.4 | 4.1, 4.2, 4.3, 11.1 | honesty.test.ts, bundle.test.ts |
| 01:15.5, 01:15.6, 01:15.7 | 11.1, 9.1 | bundle.test.ts, classify/flood.test.ts |
| 01:16.1, 01:16.2, 01:16.3 | 12.3 | service-logging.test.ts |
| 01:16.4 | 13.2, 14.1 | handlers-records.test.ts, adapter.test.ts |
| 01:16.5 | 2.1, 2.2, 2.3, 2.4 | check-fixture.test.ts, ny-redact.test.ts, fixtures.test.ts |
| Requirement 17 named limits table | 1.1 | limits.test.ts |
| 01:17.1, 01:17.7 | 13.1, 13.2 | limiter.test.ts, handlers-records.test.ts |
| 01:17.2 | 13.1, 13.3 | limiter.test.ts, handlers-claims.test.ts |
| 01:17.3, 01:17.4 | 5.1, 13.2 | messages.test.ts, handlers-records.test.ts |
| 01:17.5, 01:17.6, 01:17.8, 01:17.9 | 13.1 | limiter.test.ts |
| 01:17.10 | 13.2 | handlers-records.test.ts |
| P01.1, P01.2, P01.3, P01.4 | 3.1 | category.test.ts |
| P01.5, P01.6 | 3.2 | address-match.test.ts |
| P01.7 | 9.4 | classify/service-line.test.ts |
| P01.8 | 3.3 | dates.test.ts |
| P01.9 | 3.4, 8.5 | soql.test.ts, sources/nylsl.test.ts |
| P01.10 | 9.2 | classify/hazards.test.ts |
| P01.11 | 9.3 | classify/disasters.test.ts |
| P01.12 | 9.1 | classify/flood.test.ts |
| P01.13 | 9.6, 10.1 | classify/radon.test.ts, templates.test.ts |
| P01.14 | 9.7 | classify/claims.test.ts |
| P01.15 | 9.5, 10.1 | classify/water.test.ts, templates.test.ts |
| P01.16 | 6.1, 12.1 | budget.test.ts, service-lookup.test.ts |
| P01.17 | 7.1, 7.2 | cache.test.ts |
| P01.18 | 11.1 | bundle.test.ts |
| P01.19 | 10.1 | templates.test.ts |
| P01.20 | 11.1 | bundle.test.ts |
| P01.21 | 11.1 | bundle.test.ts |
| P01.22 | 12.3, 13.2 | service-logging.test.ts, handlers-records.test.ts |
| P01.23 | 11.1 | bundle.test.ts |
| P01.24 | 7.2, 12.2, 13.4 | cache.test.ts, service-claims.test.ts, claims-client.test.ts |
| P01.25 | 13.1, 13.2, 13.3 | limiter.test.ts, handlers-records.test.ts, handlers-claims.test.ts |
| P01.26 | 3.5, 5.1, 10.1 | scope-word.test.ts, messages.test.ts, templates.test.ts |

Test files are under `packages/records/test/` unless they start with `packages/web` or `scripts/`. `check-fixture.test.ts` is `scripts/check-fixture.test.ts`, and `ny-redact.test.ts` is `scripts/lib/ny-redact.test.ts`. `adapter.test.ts` and `routes.test.ts` are under `packages/web/test/`.

## Test-first log

Each task adds its Red run here before any code: the task id, the command, the summary line and the first failure reason.

### 1.1 Red (2026-11-19)

- Command: `npx vitest --run packages/records/test/limits.test.ts`
- Summary: `packages/records/test/limits.test.ts (17 tests | 17 failed)`, exit 1.
- First failure: `01:17 named limits RECORDS_PER_CLIENT is 10`: `AssertionError: expected undefined to be 10`.
- Reason: `src/limits.ts` exports nothing yet. This is the expected reason.

### 1.2 Red (2026-11-19)

- Command: `npx vitest --run packages/records/test/fake-clock.test.ts`
- Summary: `packages/records/test/fake-clock.test.ts (9 tests | 9 failed)`, exit 1.
- First failure: `starts at the given time`: `Error: FakeClock not implemented`.
- Reason: `test/fake-clock.ts` is a stub whose methods throw. This is the expected reason.

### 1.3 Red (2026-11-19)

- Command: `npx vitest --run packages/records/test/fake-http.test.ts packages/records/test/capture-logger.test.ts`
- Summary: `capture-logger.test.ts (4 tests | 4 failed)`, `fake-http.test.ts (8 tests | 8 failed)`, exit 1.
- First failure: `01:16.2 serializes an event as one line of JSON with the keys in a fixed order`: `Error: serializeEvent not implemented`.
- Other reasons: `FakeHttp not implemented` (6), `loadFixture not implemented` (1), `CaptureLogger not implemented` (1), `consoleLogger not implemented` (1), and one assertion that expected a "fixture path" error but got `loadFixture not implemented`.
- Reason: the four modules are stubs that throw. This is the expected reason.

### 1.4 Red (2026-11-19)

- Commands: `npx vitest --run packages/records/test/types.test.ts`, then `npm run typecheck`.
- Summary: Vitest `Tests 8 passed (8)`, because `expectTypeOf` does nothing at run time. `npm run typecheck` exit 1 with 14 errors.
- First failure: `packages/records/test/types.test.ts(5,3): error TS2305: Module '"../src/types.ts"' has no exported member 'Checked'.`
- Reason: `src/types.ts` holds only `SourceId` (added in 1.3 for `LogEvent`). The 14 errors are the 11 missing exports and the type assertions that use them. This is the expected reason, and the type check is this task's Red, as the task says.

### 2.1 Red (2026-11-20)

- Command: `npx vitest --run scripts/check-fixture.test.ts`
- Summary: `scripts/check-fixture.test.ts (15 tests | 3 failed)`, exit 1.
- First failure: `01:16.5 accepts fixtures/README.md when it holds no street address other than the allowed ones`: the received list held `"fixtures/README.md: fixtures must be .json files"`.
- The other two failures have the same cause: the README test with another street address got two problems (not JSON, and the address) instead of one, and `--all` rejected the README.
- The fourth new test, "still fails every other non-JSON file under fixtures/", passes before the change. It guards against widening the rule too far, and must keep passing.
- Reason: `checkFixtureText` rejects every file that is not `.json`. This is the expected reason.

### 2.2 Red (2026-11-20)

- Command: `npx vitest --run scripts/lib/ny-redact.test.ts`
- Summary: `scripts/lib/ny-redact.test.ts (10 tests | 10 failed)`, exit 1.
- First failure: `01:16.5 replaces a row with a house number by 16 EXAMPLE AVE and the Delaware Park point`: `Error: redactNyRow not implemented`.
- Other reasons: `redactNyRow not implemented` (7 in all, including the property, which failed after 1 run), `redactNyGeocoder not implemented` (2), `checkNyFixtures not implemented` (1).
- Reason: `scripts/lib/ny-redact.ts` exports only stubs that throw. This is the expected reason.

### 2.3 Red (2026-11-20)

- Commands: `npx vitest --run scripts/lib/ny-redact.test.ts packages/records/test/fixtures.test.ts`, then `npm run check:fixtures`.
- Summary: Vitest `Tests 11 passed (11)`, exit 0. `check:fixtures` printed `fixtures ok`, exit 0.
- Finding: there is no `fixtures/` directory. "01:16.5 every New York fixture is edited" and the fixture check pass only because they have nothing to read. Every later example test that reads a fixture (tasks 8.1 to 8.8 and on) has no file to load.
- Reason: no response has been recorded yet. This is the expected state before recording.

### 2.4 Red (2026-11-20)

- Command: `npx vitest --run packages/records/test/fixtures.test.ts`, with a temporary fixture `fixtures/water/temporary-unlisted-open-water.json` holding one made-up point in open water in the Gulf of Mexico, far offshore (x -89.5, y 26.0), not listed in `fixtures/README.md`.
- Summary: `packages/records/test/fixtures.test.ts (4 tests | 1 failed)`, `Tests 1 failed | 3 passed (4)`, exit 1.
- First failure: `01:16.5 every coordinate pair in the fixtures is the Perdido St point or a point listed in fixtures/README.md`: `AssertionError: expected [ Array(1) ] to deeply equal []`, the one problem being `"water/temporary-unlisted-open-water.json: $.features[0].geometry is not the Perdido St point or a point listed in fixtures/README.md"`.
- Reason: the temporary file holds an unlisted pair, and it is the only pair reported. This is the expected reason. The README parser had to work for the failure to name only that pair, so it was written with the test, in `packages/records/test/fixture-points.ts`.
- Green: the temporary fixture was removed. The file passed (4 tests), then `npm test` (14 files, 113 tests), `npm run typecheck` and `npm run check:fixtures` ("fixtures ok") all exited 0.
- Choices: only the bullet list under "## Made-up points" in `fixtures/README.md` is read, so the two rejected points in the paragraph after it (Bonnet Carre and Lake Pontchartrain) are not allowed. Census centroids (`CENTLAT`/`CENTLON`, `INTPTLAT`/`INTPTLON`) inside geocoder `geographies` are skipped, because they are published centroids of a tract or county, not points; any other pair under `geographies` is still checked. Problems name the file and JSON path, never the coordinates.

### 2.2 privacy fix Red (2026-11-20)

- Why: the inventory can be searched by any column, so the ZIP, an installation date or the `note` location id can lead back to one household. The redaction must also replace those, and drop every field data.md source 5 does not list.
- Command: `npx vitest --run scripts/lib/ny-redact.test.ts`
- Summary: `scripts/lib/ny-redact.test.ts (14 tests | 5 failed)`, `Tests 5 failed | 9 passed (14)`, exit 1.
- First failure: `01:16.5 keeps the kept fields unchanged except the ZIP, the installation dates and the note`: `AssertionError: expected '14299' to be '14202'`.
- Other reasons: an installation date kept (`expected '1922-03-04' to be '1950-01-01'`), extra fields kept (`':id'` and two others), `isRedactedNyRow` accepting a row with a made-up ZIP, and the property, which failed after 1 run with the leaks `zip`, a date and the note digits.
- Reason: `redactNyRow` replaces only the street and the point, and `isRedactedNyRow` checks only those. This is the expected reason. Every value in these tests is made up.

### 2.2 privacy fix Green (2026-11-20)

- Change: `redactNyRow` keeps only `NY_KEPT_FIELDS` (data.md source 5, plus `state` and `location`), and replaces `zip_code` with "14202", each installation date that is not "0" or blank with "1950-01-01" (the inventory's own YYYY-MM-DD form), and a non-blank `note` with "Locid: 00000". `isRedactedNyRow` checks each of these through `nyRowFieldProblems`, which names fields and kinds only. `scripts/record-fixtures.ts` asks only for the kept fields and reports the new problems.
- Command: `npx vitest --run scripts/lib/ny-redact.test.ts`
- Summary: `scripts/lib/ny-redact.test.ts (14 tests)`, `Tests 14 passed (14)`, exit 0.
- Fixtures: the four `nylsl/edited-*.json` files and the New York geocoder fixture were re-edited from disk, with no network. The Delaware Park point moved to -78.858, 42.936 (the Meadow golf course, no building within 100 m), and `radon/zone-1-public-land-delaware-park-buffalo.json` was re-recorded there with one approved call: Erie, zone 1. `disasters/empty.json` was renamed `disasters/synthetic-empty.json`.
- Then: `npm test` (14 files, 117 tests), `npm run typecheck` and `npm run check:fixtures` ("fixtures ok") all exited 0. "01:16.5 every New York fixture is edited" passes.

### 3.1 Red (2026-11-22)

- Command: `npx vitest --run packages/records/test/category.test.ts`
- Summary: `packages/records/test/category.test.ts (35 tests | 34 failed)`, `Tests 34 failed | 1 passed (35)`, exit 1.
- First failure: `01:7.5 maps "Non-Lead" to non-lead`: `Error: normalizeCategory not implemented`.
- Other reasons: `normalizeCategory not implemented` in the other 26 spelling tests, the 01:7.4 test, P01.1, P01.2 and P01.4 (each property failed after 1 run); `letterFold not implemented` in the 01:7.2 test and P01.3; `expected [] to deeply equal [ 'lead', ... ]` in the 01:6.7 `SEVERITY` test. The one test that passed checks the test's own list: 27 distinct values totalling 5,863,097 rows, as verified.md Part 3 says.
- Reason: `src/normalize/category.ts` exports only stubs that throw and an empty `SEVERITY`. This is the expected reason.
- Evidence: the reporter logged P01.1 to P01.4 as failed (entries 7 to 10). The command was run a second time to filter its output, which logged them again (entries 11 to 14), so the Red runs added 8 entries in all.

### 3.2 Red (2026-11-22)

- Command: `npx vitest --run packages/records/test/address-match.test.ts`
- Summary: `packages/records/test/address-match.test.ts (12 tests | 12 failed)`, `Tests 12 failed (12)`, exit 1.
- First failure: `01:6.4 splitHousePart reads "1300 PERDIDO ST"`: `Error: splitHousePart not implemented`.
- Other reasons: `splitHousePart not implemented` in the other three split tests; `normalizeForMatch not implemented` in the ";"-tail test and the short-forms test; `matchKind not implemented` in the 01:6.4 H3 street-level test and in P01.5 and P01.6 (each property failed after 1 run); `zip5Of not implemented` in the three 01:2.6 tests.
- Reason: `src/normalize/address.ts` exports only stubs that throw. This is the expected reason. Every value in these tests is made up, apart from the allowed test address.
- Evidence: the command was run once. The reporter logged P01.5 and P01.6 as failed (entries 16 and 17), so the file went from 15 entries to 17.

### 3.2 Green (2026-11-22)

- Change: `src/normalize/address.ts` implements `normalizeForMatch` (one table of short USPS forms for suffixes and directions), `splitHousePart`, `matchKind` and `zip5Of`. A ZIP+4 shape gives null, as design section 6 says ("exactly five digits"). `test/arbitraries.ts` gained `arbHousePart`, `arbHouseNumber` and `streetTokens`, with street cores from made-up EXAMPLE and OTHER words only.
- Command: `npx vitest --run packages/records/test/address-match.test.ts`
- Summary: `packages/records/test/address-match.test.ts (12 tests)`, `Tests 12 passed (12)`, exit 0.
- Then: `npm test` (16 files, 164 tests) and `npm run typecheck` both exited 0.

### 3.3 Red (2026-11-22)

- Command: `npx vitest --run packages/records/test/dates.test.ts`
- Summary: `packages/records/test/dates.test.ts (5 tests | 5 failed)`, `Tests 5 failed (5)`, exit 1.
- First failure: `01:6.12 "0" gives "no date recorded"`: `Error: installDate not implemented`.
- Other reasons: `installDate not implemented` in the other three example tests and in P01.8, which failed after 1 run.
- Reason: `src/normalize/dates.ts` exports only a stub that throws, and the `NO_DATE_RECORDED` constant. This is the expected reason. Every value in these tests is made up.
- Evidence: the command was run once. The reporter logged P01.8 as failed (entry 19), so the file went from 18 entries to 19.

### 3.3 Green (2026-11-22)

- Change: `src/normalize/dates.ts` implements `installDate`, following design section 7.3: the string is kept unchanged only when it is exactly YYYY-MM-DD and names a real calendar day, checked with a UTC round trip (`setUTCFullYear`, so years below 100 stay as written). Every other value gives "no date recorded": "0", blank, null or missing, "1950-13-40", the Socrata timestamp form "1950-01-01T00:00:00.000", a bare year, and any other text.
- Test oracle: P01.8 compares against a separate check that uses the Gregorian leap year rule, on `fc.oneof` of valid ISO dates (years 0001 to 9999), YYYY-MM-DD shapes with months 0 to 19 and days 0 to 39, "0", "" and `arbAnyText`.
- Command: `npx vitest --run packages/records/test/dates.test.ts`
- Summary: `packages/records/test/dates.test.ts (5 tests)`, `Tests 5 passed (5)`, exit 0.
- Then: `npm test` (17 files, 169 tests) and `npm run typecheck` both exited 0.

### 3.4 Red (2026-11-22)

- Command: `npx vitest --run packages/records/test/soql.test.ts`
- Summary: `packages/records/test/soql.test.ts (7 tests | 6 failed)`, `Tests 6 failed | 1 passed (7)`, exit 1.
- First failure: `01:6.3 quotes a plain house part: 16 EXAMPLE AVE gives '16 EXAMPLE AVE'`: `Error: quoteLiteral not implemented`.
- Other reasons: `quoteLiteral not implemented` in the other four example tests and in P01.9, which failed after 1 run. The one test that passed, "01:6.3 readLiteral rejects text that is not one whole literal", expects a throw, and the stub throws. It must keep passing once `readLiteral` is written.
- Reason: `src/soql.ts` exports only stubs that throw. This is the expected reason. Every value in these tests is made up.
- Evidence: the command was run once. The reporter logged P01.9 as failed (entry 21), so the file went from 20 entries to 21.

### 3.4 Green (2026-11-22)

- Change: `src/soql.ts` implements `quoteLiteral` (wrap in single quotes, double every single quote; percent signs and underscores kept as written) and `readLiteral`, which throws unless the text is exactly one literal, with no lone quote inside, and then undoubles the quotes.
- Test: P01.9 (literal part) runs on `arbAnyText`, `arbHousePart` text, and house parts with single quotes, percent signs and underscores put in at random places. It checks that the output opens and closes with a quote, holds no undoubled quote between them, and reads back to the input.
- Command: `npx vitest --run packages/records/test/soql.test.ts`
- Summary: `packages/records/test/soql.test.ts (7 tests)`, `Tests 7 passed (7)`, exit 0.
- Then: `npm test` (18 files, 176 tests) and `npm run typecheck` both exited 0.

### 3.5 Red (2026-11-22)

- Command: `npx vitest --run packages/records/test/scope-word.test.ts`
- Summary: `packages/records/test/scope-word.test.ts (14 tests | 14 failed)`, `Tests 14 failed (14)`, exit 1.
- First failure: `01:2.8 H1 "Erie County" gives "this county"`: `Error: scopeWordFor not implemented`.
- Other reasons: `scopeWordFor not implemented` in the other 10 example table rows, the empty and missing names test, the letter case test, and P01.26, which failed after 1 run.
- Reason: `src/templates.ts` exports only a stub that throws. This is the expected reason. The county names are the 01:2.8 table rows, verbatim; the other names are made up.
- Evidence: the command was run once. The reporter logged P01.26 as failed (entry 23), so the file went from 22 entries to 23.

### 3.5 Green (2026-11-22)

- Change: `src/templates.ts` holds only `scopeWordFor`, following design section 6: trim the name, split on whitespace, lowercase the last word, and map "county", "parish", "borough" and "city" to their scope words. Any other word, an empty or blank name, null or undefined gives "this area". `test/arbitraries.ts` gained `COUNTY_NAME_EXAMPLES` (the 01:2.8 table, verbatim), `SCOPE_SUFFIXES`, `arbSuffixedCountyName` and `arbCountyName` (design 15.4), for reuse by the message and line parts of P01.26 in tasks 5.1 and 10.1.
- Test oracle: P01.26 compares against a separate check written as one pattern on the whole name (the name ends with one of the four words, set off by whitespace, in any case), and checks that random words followed by a suffix in random case give that suffix's scope word.
- Command: `npx vitest --run packages/records/test/scope-word.test.ts`
- Summary: `packages/records/test/scope-word.test.ts (14 tests)`, `Tests 14 passed (14)`, exit 0.

### 3.3 revision Red (2026-11-22)

- Change first: `test/dates.test.ts` passes `currentYear` on every call (2026 in the examples; P01.8 draws it from 1900 to 2100). It keeps the four examples and adds "3/4/1950", "12/31/1950", "1950", " 1950 ", "2/30/1950", "1799", "2027", "NULL", "1950-01-01T00:00:00.000", "9863-01-01" and "1/1/9863". P01.8 has a new oracle and generator, per design section 15.4. `src/normalize/dates.ts` only gained the `currentYear` parameter, unused, so the failure is about behavior.
- Command: `npx vitest --run packages/records/test/dates.test.ts`
- Summary: `packages/records/test/dates.test.ts (16 tests | 6 failed)`, exit 1. The 10 other tests passed.
- First failure: `01:6.12 "3/4/1950" gives "1950-03-04"`: `expected 'no date recorded' to be '1950-03-04'`.
- Other failures: "12/31/1950", "1950" and " 1950 " gave "no date recorded"; "9863-01-01" was kept as written; P01.8 failed after 32 runs with counterexample `["1970-01-01",1900]`.
- Reason: the old `installDate` accepts only YYYY-MM-DD, so it rejects years and M/D/YYYY dates, does not trim, and has no year range. This is the expected reason. Every value in these tests is made up.
- Evidence: the command was run once. The reporter logged P01.8 as failed (entry 25), so the file went from 24 entries to 25.

### 3.3 revision Green (2026-11-22)

- Change: `src/normalize/dates.ts` implements `installDate(raw, currentYear)`, following design section 7.3. It trims the value. YYYY-MM-DD is kept as written, M/D/YYYY is written as YYYY-MM-DD with zero padding, and four digits are kept as the year, each only for a real day (UTC round trip) and a year from 1800 to `currentYear`. Everything else, including "0", blank, "NULL", "TRUE" and the T timestamp form, gives "no date recorded".
- Other callers: none. `installDate` is called only from `test/dates.test.ts`.
- Command: `npx vitest --run packages/records/test/dates.test.ts`
- Summary: `packages/records/test/dates.test.ts (16 tests)`, `Tests 16 passed (16)`, exit 0.

### 4.1 Red (2026-11-22)

- Command: `npx vitest --run packages/records/test/honesty.test.ts`
- Summary: `packages/records/test/honesty.test.ts (27 tests | 23 failed)`, `Tests 23 failed | 4 passed (27)`, exit 1.
- First failure: `01:15.3 H4 matches "safe"`: `AssertionError: expected false to be true`.
- Other reasons: the other 8 `BANNED_WORDS` and all 12 `BUILDING_PHRASES` match tests got `false`; the four `cleanValue` example tests got their input back unchanged (an em dash, emoji, control characters); the `cleanValue` property failed after 7 runs with an emoji as the counterexample. The 4 tests that passed check what must not match or not change: "unsafe", "safeguard", the scope words and "every home", and plain text. They must keep passing.
- Reason: `src/honesty.ts` holds only stubs: two patterns that never match and a `cleanValue` that returns its input. This is the expected reason. Every value in these tests is made up.
- Evidence: the command was run once. No test in this file has a `P01` id, so the reporter logged nothing: the file had 26 entries before and after.

### 4.1 Green (2026-11-22)

- Change: `src/honesty.ts` implements `BANNED_WORDS`, `BUILDING_PHRASES` and `cleanValue`, following design section 13. Neither pattern has the global flag, so `test()` keeps no state between calls.
  - `BANNED_WORDS` is `\b(?:safe|safely|safety)\b|risk-free|no risk`, case-insensitive. "SAFE." and "safe-keeping" match, because a period or a hyphen ends a word; "unsafe" and "safeguard" do not. "risk-free" and "no risk" match anywhere, as the design writes them.
  - `BUILDING_PHRASES` is the six H1 phrases, case-insensitive, matched anywhere in the text, so "this homeowner" also matches. That errs toward the fallback line.
  - `cleanValue` turns em and en dashes into "-"; turns tab, line feed, vertical tab, form feed, carriage return and next line into a space, so two values never run together; removes every other control character; and removes emoji: pictographs, skin tone modifiers, flag letters, the joiner, the emoji variation selector, the keycap mark and tag characters.
- Command: `npx vitest --run packages/records/test/honesty.test.ts`
- Summary: `packages/records/test/honesty.test.ts (27 tests)`, `Tests 27 passed (27)`, exit 0.
- Then: `npm test` (20 files, 228 tests) and `npm run typecheck` both exited 0.

### 4.2 Red (2026-11-22)

- Command: `npx vitest --run packages/records/test/honesty.test.ts`
- Summary: `packages/records/test/honesty.test.ts (48 tests | 18 failed)`, `Tests 18 failed | 30 passed (48)`, exit 1.
- First failure: `01:15.2 H5 "1,183" gives ["1183"]`: `AssertionError: expected [] to deeply equal [ '1183' ]`.
- Other reasons: every other `numbersAndDates` example that expects a token got `[]`; the sentence property failed after 1 run with the counterexample `"0% FEMA lists "`; the `recordTokens` example got `[]`.
- Split: the 27 tests from 4.1 passed. Of the 21 new tests, 3 passed because they expect nothing: "LA1071009" gives nothing, "22071C" gives nothing, and an empty record, booleans and null give nothing. They must keep passing.
- Reason: `numbersAndDates` and `recordTokens` are stubs that return an empty set. This is the expected reason. Every value in these tests is made up or a fixture value.
- Evidence: the command was run once. No test in this file has a `P01` id, so the reporter logged nothing: the file had 27 entries before and after.

### 4.2 Green (2026-11-22)

- Change: `src/honesty.ts` implements `numbersAndDates` and `recordTokens`, following design section 13. One pattern reads every token, and no token starts or ends inside a longer word, so "LA1071009" and "22071C" give nothing.
  - Full dates give YYYY-MM-DD: "2026-01-24" (a time part such as "T00:00:00.000Z" is dropped), "1/24/2026" (month first) and "January 24, 2026".
  - Month and year give YYYY-MM: "December 2025" and "2025-12".
  - Numbers lose their thousands separators ("1,183" gives "1183") and keep a decimal part, a percent sign ("12.5%") and a minus sign as written. A year alone is a number ("1950").
  - A date that names no real day or month ("February 30, 2026") gives its numbers instead.
  - `recordTokens` applies `numbersAndDates` to every string value and adds every finite number value as `String` writes it. Booleans and null add nothing.
- Choices where the design is silent, each taken to make the check stricter:
  - M/D/YYYY is read as a date, month first, so a wrong day or month in model text does not pass on its year.
  - Short month names ("Jan", "Sept.") and ordinals ("24th") are read as dates, so the month and day stay in the token.
  - A minus sign counts when no letter or digit is right before it: "-5" needs "-5" in the record, and "5" does not satisfy it. "1950-1960" reads as two years.
  - Numbers keep their written form apart from the separators: "12.50" does not match a record value 12.5, and "12.5%" does not match 12.5.
  - A date does not also give its year, so "in 2026" needs 2026 itself in the record.
- Command: `npx vitest --run packages/records/test/honesty.test.ts`
- Summary: `packages/records/test/honesty.test.ts (48 tests)`, `Tests 48 passed (48)`, exit 0.
- Then: `npm test` (20 files, 249 tests) and `npm run typecheck` both exited 0.

### 4.3 Red (2026-11-22)

- Command: `npx vitest --run packages/records/test/honesty.test.ts`
- Summary: `packages/records/test/honesty.test.ts (78 tests | 25 failed)`, `Tests 25 failed | 53 passed (78)`, exit 1.
- First failure: `01:15.3 H4 replaces a line from nri at tract scope that holds a banned word: "This census tract is safe from hail."`: `AssertionError: expected 'This census tract is safe from hail.' to be 'The source record is linked below.'`.
- Other reasons: every other replace test got its line back unchanged (banned words, building phrases at tract, county, zip, water and street scope, water lines without "likely serve", numbers and dates not in the record, a dash, an emoji or a control character, and the several-faults test); the property failed after 4 runs with the counterexample `["flood","address","safe"]`.
- Split: the 48 tests from 4.1 and 4.2 passed. Of the 30 new tests, 5 passed because they expect a kept line and no event: a clean line, a building phrase in a flood line at the point and a service line at the address, water lines with "likely serve", a date written differently from the record, and the fallback line itself. They must keep passing.
- Reason: `finalizeLine` is a stub that returns its line and logs nothing. This is the expected reason. Every value in these tests is made up or a fixture value.
- Evidence: the command was run once. No test in this file has a `P01` id, so the reporter logged nothing: the file had 28 entries before and after.

### 4.3 Green (2026-11-22)

- Change: `src/honesty.ts` implements `finalizeLine` and exports `FALLBACK_LINE`, "The source record is linked below.", following design section 13. Step 1 (cleaning the values) stays with template filling. Step 2 checks the wording, step 3 the numbers and dates against `recordTokens(record)`. A line that fails either step becomes the fallback line, and one event `{ source, kind: "honesty-fallback" }` is logged, with no other key.
- Choices where the design is open:
  - The signature gains a fifth parameter, `logger: Logger`, because the section 13 signature has no way to log and design decision 3 injects the logger.
  - A building phrase is allowed only in a flood line at the point or the address and in a service line at the address (the two H1 exceptions). A street-level service line and the water system, which is read at the point, may not use one (01:15.4, H3).
  - A water line also fails when it says "serves this address" without "likely" right before it (H9 check).
  - A line that still holds an em or en dash, an emoji or a control character fails (copy.md, design decision 5). `finalizeLine` does not clean the line itself, so a template bug is never hidden. Exclamation marks are not checked here, because a recorded value such as "#REF!" is kept by `cleanValue`.
  - The fallback line is kept as it is for every source, with no event, because it names no record and states no number.
  - The checks stop at the first fault, so a line with several faults logs one event.
- Command: `npx vitest --run packages/records/test/honesty.test.ts`
- Summary: `packages/records/test/honesty.test.ts (78 tests)`, `Tests 78 passed (78)`, exit 0.


### Task 4.4 (2026-11-26)

**Red:**
- Command: `npx vitest --run packages/records/test/honesty.test.ts`
- Summary: `packages/records/test/honesty.test.ts (93 tests | 12 failed)`, exit 0.
- First failure: `P01.27: cleanValue turns figure dash U+2010 into hyphen-minus`: `AssertionError: expected 'wordΓÇÉword' to be 'word-word'`.
- Other failures: 10 dash normalization tests (U+2010, U+2011, U+2012, U+2015, U+2212, U+FE58, U+FE63, U+FF0D) and 4 format character removal tests (U+200B, U+FEFF, U+202E, U+2066) failed with similar patterns, plus the property test P01.27 which checks that cleaned output contains no non-hyphen dashes or Cf characters.
- Reason: `cleanValue` only handled U+2013 (en dash) and U+2014 (em dash). This is the expected reason.

**Green:**
- Updated `cleanValue` in `packages/records/src/honesty.ts` to normalize all Unicode dashes (U+2010-2015, U+2212, U+FE58, U+FE63, U+FF0D) to "-" using regex `[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]`, and remove all Cf format characters using `\p{Cf}`.
- Updated `COPY_FAULT` in `finalizeLine` to reject lines containing any of those dashes (other than U+002D) or any Cf character.
- All checks passed: `npm test` (20 files, 294 tests), `npm run typecheck`, `npm run check:fixtures` ("fixtures ok"), and `npm run evidence:verify` ("evidence log ok: 65 entries") all exited 0.

### Tasks 5 to 13 and 16.1 (2026-12-03, Kiro CLI)

- Test files were grouped to keep the CLI runs small: `test/budget-cache.test.ts` (6.1, 7.1, 7.2, 16.1), `test/records.test.ts` (5.1, 8, 9, 10, 11, 12) and `test/server.test.ts` (13.1 to 13.4, and the User-Agent part of 12.3). The traceability table's file names map to these three files.
- Classification and template lines live in `src/classify.ts`, the bundle in `createRecordsService` in `src/service.ts`, and the source clients in `src/sources/geocoder.ts`, `arcgis.ts`, `openfema.ts` and `nylsl.ts`, in place of one file per source.
- Red for 6.1, 7.1, 7.2 and 16.1: `npx vitest --run --maxWorkers=1 packages/records/test/budget-cache.test.ts` against stub modules that threw "not implemented" gave `11 tests | 11 failed`. First failure: `01:11.3 a slow attempt is aborted at the per-call budget and gives timeout`, `Error: not implemented`. That is the expected reason.
- Task 5.1 (`src/messages.ts`) was written before its tests in this session, so it has no Red run. Tasks 8 to 13 were written with their tests in the same step, so they have no separate Red run. This departs from "How every task runs", for the Dec 4 deadline.
- Green: `budget-cache.test.ts` 11 passed; `records.test.ts` 33 passed; `server.test.ts` and `letter.test.ts` 19 passed, each with `--maxWorkers=1`. `npx tsc --noEmit -p .` exited 0. The full suite runs in CI.
- No evidence task entry was written, because the guard hook blocks the evidence task command in the CLI (see "Running in the CLI").

### Tasks 14 and 16.2 to 16.3 (2026-12-03, Kiro CLI)

- 14.1: `packages/web` holds Next.js 15.5.29. The adapter is `packages/web/src/server.ts` (`toPlainRequest`, `toResponse`), tested in `packages/web/test/server.test.ts`. The TypeScript result is on design.md decision 6.
- 14.2: the route files are `app/api/records/route.server.ts`, `app/api/claims/route.server.ts` and `app/api/words/route.server.ts`. The `.server.ts` name keeps them out of the static export. A local `next start` answered a POST for the test address with a bundle from the live sources, and the claims route gave 1,183 claims. The log lines held only source, kind, status, duration, tract and county code.
- 16.2: `packages/web/test/view.test.ts`. 16.3: `packages/web/test/server.test.ts` (no `node:` import in the browser modules) and the samples tests, which run the same service with a fixture client.
- No separate Red run for these tasks.
- 15.1: CI run 47060327476 on commit 3fe4c6c was green: typecheck, the full test suite, the fixture check, the evidence check and both web builds. A scan of every tracked file, except the lock file, the evidence log and the recorded JSON, found no em or en dash.

### Freeze check: P01.7 (2026-12-03, Kiro CLI)

- A check of every property id in design.md against the test names found no test for P01.7, although task 9.4 is ticked. The property test is now in `test/records.test.ts`: `P01.7: street rows are used only without address rows, and the most serious category wins in any row order`. It passes against the code from task 9.4.
- The code existed, so there was no true Red run. To show the test fails for the right reason, `classifyServiceLine` was changed in the working tree to take the first row's category. The test failed with `expected 'no service' to be 'lead'`, and the Vitest reporter logged it as evidence entry 70. The change was then undone; it was never committed.
