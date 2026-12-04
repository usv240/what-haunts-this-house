# What Haunts This House

Kiroween 2026 entry, Costume Contest category. Apache-2.0.

> New York's water systems have not yet identified the material of over two million service lines. Families buying there deserve to know before signing.
>
> Source: New York State Lead Service Line Inventory, https://health.data.ny.gov/d/j63k-4n92: 2,013,360 lines not yet identified, counted Dec 3, 2026 ([docs/headline.md](docs/headline.md)).

## 4 million lead service lines across the US

EPA's 7th Drinking Water Infrastructure Needs Survey: "The 7th DWINSA now estimates a total of four million lead service lines." (https://www.epa.gov/dwsrf/epas-7th-drinking-water-infrastructure-needs-survey-and-assessment, page updated May 20, 2026). Who it reaches: CDC says "Even low levels of lead in blood are associated with developmental delays, difficulty learning, and behavioral issues." (https://www.cdc.gov/lead-prevention/about/index.html).

**Measured by this project:** in a held-out field study of 50 public buildings, the house was drawn for 48 of 50, with a median of 2.0 s and a 90th percentile of 5.5 s to the house ([docs/field-study.md](docs/field-study.md), run on Dec 4, 2026, rerun with `npm run field-study`).

**Who it can help:** 11.6 percent of people in the US moved to a different home in 2025 (Census, American Community Survey 2025, https://www.census.gov/topics/population/migration/guidance/acs-1yr.html). Replacing the customer-owned part of a lead service line costs $1,920 to $5,400, median $3,273, EPA estimates (Federal Register, 89 FR 86418, footnote 22, Oct 30, 2024). With this page, a buyer or renter types an address, sees nine public records as ghosts in a drawn house, each with its source, and copies a polite letter of questions for the seller or landlord.

**Try it now:** https://usv240.github.io/what-haunts-this-house/

## What runs live today, what is a labelled example, what comes next

| Part | Today | Labelled example | Next |
|---|---|---|---|
| Nine public record sources | Live, read from your browser with no key, for any US address | The two sample buttons replay recorded replies | More water systems with a service line layer |
| Address-level service line | Live in New York State, from the state inventory | "16 Example Ave, New York (edited)": the row is edited to point to no real home | Other states as they publish inventories |
| Counts within 250 meters | Live in seven water systems (Philadelphia, San Antonio, Dallas, Denver, Detroit, DC Water, Pittsburgh) | | More systems |
| Voice lines | Live from Claude Haiku 5.5 on Amazon Bedrock, through one guarded Lambda function, each marked "Written by a model." | | |
| The letter and the water system request | Live templates built from the records, copy or print | | |
| Field study | 50 public buildings, measured Dec 4, 2026 | | A national sample, and testers on real home searches |

## Safety, law and privacy

- This page reads public records. It is general information, not legal, medical, insurance or engineering advice. EPA advises testing every home for radon, and a water test is the way to learn what is in the water.
- The flood insurance line follows the National Flood Insurance Act of 1968 and the Flood Disaster Protection Act of 1973 (42 U.S.C. 4012a): the page states that a federally backed mortgage in a special flood hazard area requires flood insurance, and states it exactly when FEMA's record marks the point as one (honesty rule H7).
- Service line wording follows EPA's Lead and Copper Rule Improvements (89 FR 86418): a line whose material is unknown is "not yet identified", never lead and never non-lead (rule H2).
- The Census Bureau API terms ask users not to use the data to identify any person or household. The page and the field study publish no address or match.
- What is never stored: no account, no cookie, nothing in the URL, no analytics, no log on the static site. The page keeps one browser value, `whth-theme`. The server version logs the source name, result kind, HTTP status, duration, tract and county code, for 1 day. A read-only Kiro agent, the privacy warden, sweeps the repository, the built site and the function logs (`docs/agent-runs/privacy-warden-2026-12-03.md`).

## Use this in your own AWS project

Two parts of this repository are built to reuse.

**The guarded Lambda function template.** `infra/template.json` is one AWS SAM template for a public function URL that calls Amazon Bedrock at a bounded cost: a least-privilege role (`bedrock:InvokeModel` on one inference profile and its model through that profile, and writes to its own log group), reserved concurrency 2, a salted-hash per-IP rate limit and request caps in code (`packages/records/src/limits.ts`), CORS to one origin (`https://usv240.github.io`, POST only), JSON logs with a system level of WARN and 1-day retention, and a 10 US dollar budget alert. To use it: copy the template, change the origin in `FunctionUrlConfig.Cors`, set the `ModelProfileId`, `FoundationModelId` and `AlertEmail` parameters, then run `aws cloudformation package` and `aws cloudformation deploy`. The full steps and the worst-case hour (0.46 USD, from `packages/lambda/src/cost.ts`) are in [docs/server-version.md](docs/server-version.md).

**The haunted-records Kiro power.** `kiro-cli powers install ./powers/haunted-records` adds a skill, two steering files and a count-only MCP server with three tools (`records_for_address`, `claims_count`, `explain_ghost`). Every answer passes a guard that refuses an address, a ZIP code with a date, coordinates or a tract id. Copy the guard (`packages/mcp/src/quasi.ts`) into any MCP server that handles home records.

## Judges: try it
![The first screen at 1440 px: the EPA number, the empty house with the address form on its doorstep, and New here](docs/screenshots/first-screen-1440.png)

1. The first screen shows the EPA number with its source, the CDC line, an empty drawn house with the address form on its doorstep, and "New here?" beside it. "What this page reads and keeps" is closed fine print under the form. Press any "i" for a plain definition.
2. Press **Sample: 1300 Perdido St, New Orleans**. The sample plays recorded public replies, with no network call, so it works even if a source is down. The house wakes up in stages: a status list ("The records, as they arrive") moves each source from Waiting to Reading to Answered, each room lights as its source answers, and the ghosts enter one after another. The disaster declarations are tally marks on the attic door frame, one per declaration, with their count on the attic card.
3. Press **Sample: 16 Example Ave, New York (edited)** to see the service line ghost in the basement. That address and its inventory row are edited so they point to no real home. In the basement card, press **Check the pipe yourself** for the Pipe Test: EPA's Protect Your Tap steps, then "What did you find?". EPA's result for your choice shows, and your answer is added to the request to the water system. It stays in the page's memory.
4. Type your own US address. Your browser asks each public source directly. In the seven water systems that publish a layer (Philadelphia, San Antonio, Dallas, Denver, Detroit, DC Water and Pittsburgh), the basement card also counts the service lines listed within 250 meters of the address, by class, with a link to the system's own lookup page. When the server version answers, each ghost may then say one short line in its own voice, marked "Written by a model." right after it. The record lines and the letter are always templates.
5. Press any ghost, quiet lamp or list entry to open its source panel: the record as the source sent it, its version, and a link to the public record.
6. Scroll to "Questions to ask before you sign" for the letter to the seller or landlord. Copy or print it.

The "Night" button switches to the dark theme, and the page remembers the choice: it stores one value, `whth-theme`, holding "night" or "light". The button then reads "Day". With reduced motion set in your system, the ghosts stand still in their final pose.

### If the live link is blocked

The samples need no network call after the page loads: they read recorded replies built into the page. Screenshots taken by `scripts/visual-check.ts` are in [docs/screenshots/](docs/screenshots/), for example the Perdido sample at 1440 px: [docs/screenshots/perdido-1440.png](docs/screenshots/perdido-1440.png).

### Offline path

These need a clone and Node.js 22.18 or later. The first two need no `npm ci`. The output below was measured on Dec 4, 2026.

```
npm run check:fixtures
```

Expected: `fixtures ok`.

```
npm run evidence:verify
```

Expected: `evidence log ok: 89 entries` on Dec 4, 2026. The number grows as tasks are logged.

```
npm ci
npx vitest --run --no-file-parallelism --maxWorkers=1 packages/records/test
```

Expected: `Test Files  20 passed (20)` and `Tests  325 passed (325)`. Tests never call the network: `tests/setup/no-network.ts` replaces `fetch` with a function that throws.

## What it does

Type any US address and meet what haunts it. Each ghost is one public record rated high for that place: a hazard rated "Relatively High" or "Very High" for the census tract by the FEMA National Risk Index, a special flood hazard area at the address point, EPA radon zone 1 for the county, or, in New York State, a service line the state inventory lists as lead, galvanized requiring replacement, or not yet identified. Every other record is a lit, quiet room, so you see what was checked. The county's federal disaster declarations are counted in the attic. A house with no ghosts reads "No high ratings on these records." The page never says a home is free of hazards. The address-level service line record covers New York State. In seven other water systems the page shows counts near the address, never the address's own line. Elsewhere the basement card says so and names the water system that likely serves the address, from EPA's service area map.

The page then writes a polite letter with the questions to ask about flood damage, insurance claims and repairs, the documents to request, the county's disaster declarations and the NFIP claims count for the ZIP code. With a lead or unknown service line it also writes a request to the water system that likely serves the address.

One number from the New York inventory (docs/headline.md): 2,479,527 of its 5,863,097 service lines are lead (418,101), galvanized requiring replacement (48,066), or not yet identified (2,013,360), counted on Dec 3, 2026 from rows updated Oct 6, 2026.

## Two versions of the same page

| | Static site (live link above) | Server version |
|---|---|---|
| Host | GitHub Pages, built by `.github/workflows/pages.yml` | One AWS Lambda function behind a function URL, from `infra/template.json`. `amplify.yml` is a second way to host it, on Amplify Hosting. |
| Who calls the sources | Your browser, directly. No proxy. | Our route handlers (`/api/records`, `/api/claims`) |
| Ghost lines | Templates. Each ghost may also say one voice line from the server version's `/api/words` when it answers | Templates. Each ghost may also say one voice line from Claude Haiku 5.5 on Amazon Bedrock (`/api/words`) when it passes the voice check |
| Cache | Page memory, 24 hours, at most 500 entries, the oldest out first | Server memory, same rules |
| Rate limits | None of ours | 10 lookups per client and 120 per instance per 60 second window |

The cache rules are in `.kiro/steering/data.md` ("Cache") and in code: `CACHE_TTL_MS` (24 hours) and `CACHE_MAX_ENTRIES` (500) in `packages/records/src/limits.ts`, used by `packages/records/src/cache.ts`, which keys each entry by a SHA-256 hash, never by the address. The rate limits are `RECORDS_PER_CLIENT`, `RECORDS_PER_INSTANCE` and `WINDOW_SECONDS` in the same `limits.ts`.

### Which sources answer a browser

Checked on Dec 3, 2026 (docs/sources/verified.md Parts 6 and 7). All nine are read by the static site:

| Source | From the browser |
|---|---|
| Census geocoder | Yes, by JSONP (`format=jsonp`). It sends no CORS header, so the page loads its reply as a script with a one-time callback name and accepts only an object. |
| FEMA National Flood Hazard Layer, layer 28 | Yes, CORS |
| FEMA National Risk Index, census tracts | Yes, CORS |
| OpenFEMA disaster declarations v2 | Yes, CORS |
| New York State lead service line inventory | Yes, CORS |
| EPA community water system boundaries | Yes, CORS |
| EPA radon zones | Yes, CORS |
| OpenFEMA NFIP redacted claims v3 | Yes, CORS |
| Service line layers of the seven covered water systems (counts only) | Yes, CORS (Part 7) |

The model step runs on the server, because it needs AWS credentials. The static site asks the server version's `/api/words` for it.

Privacy: on the static site your browser sends the query to each source, so each source sees the address or point it is asked about and your network address. When the server version answers, the page also sends it the records behind each ghost, without the address: the service line record goes without `street_address`, `zip_code` and `locality`. The page says so in "What this page reads and keeps" under the address field. The page sets no cookie, keeps nothing in the URL, writes no log and loads no analytics. It stores one value in the browser: the key `whth-theme`, holding "night" or "light" for the theme. The server version logs the source name, result kind, HTTP status, duration, tract and county code, and keeps its log for 1 day.

## Server version

**Function URL:** https://lplzbyfhi47ami4wxwnw63hshe0taiwc.lambda-url.us-east-1.on.aws

What it adds to the static site:

- Each ghost can say one line in its own voice, written by Claude Haiku 5.5 on Amazon Bedrock, beside its record line. The function and then the page check every voice line (`packages/records/src/voice-check.ts`): no digit or number word, no word that honesty rules H1 and H4 ban, no hazard but the ghost's own, and at most 90 characters. A line that fails is dropped, and the ghost stays silent. Each voice line is marked "Written by a model." right after it, in the ghost list and the source panel. The record lines and the letter, on screen, copied or printed, are always the templates.
- If the function is down, slow (8 seconds) or refuses, the ghosts stay silent and nothing else on the page changes. The records always come from your browser, so the static site works without the function.
- The same records and claims routes as the Next.js server version, with the rate limits.

The cost guards (reserved concurrency 2, a 1,000 token cap per model call, one model call per instance per minute, 1-day logs, a 10 US dollar budget alert), the worst-case hour worked out by `packages/lambda/src/cost.ts`, where each price comes from, and how to redeploy it are in [docs/server-version.md](docs/server-version.md).

## How Kiro built this

The brief, docs/brief.md, was written with Claude Code on Nov 14, 2026, before any Kiro work. It is pre-existing work. Every other file was written by Kiro: the IDE through November, then Kiro CLI 3.8.1 from Dec 3. Each paragraph below names the files and the run record a judge can open.

**Specs.** `.kiro/specs/01-address-to-records` to `07-opening-order`, each with requirements in EARS form, a design with numbered correctness properties, and tasks. Tests cite criteria by id (`01:6.7`). Spec 05 added the power, the MCP server, the agents, the cost caps and the hook and steering checks. Spec 06 added the field study, the first screen, the house that wakes up as each record arrives, voice lines, the Pipe Test, counts near the address for seven water systems, and the fixes from a second judge pass and the cloud review. Spec 07 set the opening order (the personal statement, the EPA number, the measured result, then the action), the README sections below the opening, and the fixes from the round 3 judges (`docs/agent-runs/judge-r3-*`). Each tasks.md says, for each task, the Red run, the Green run and the ci run that closed it. Spec 04's server version was approved by the user on Dec 3, 2026; its revision rows dated 2026-12-04 were written on Dec 3, and each table now ends with a correction row that says so.

**Steering.** Ten files in `.kiro/steering/`. Five are `always`, because they govern every line of text, every source call and every task: product, data, honesty (rules H1 to H10, each tested by name), copy and testing. `design.md`, `aws-cost.md` and `mcp-tools.md` are `fileMatch`, so the page, cost and tool rules load only when that code is touched. `fixtures.md` is `auto` and loads when someone asks to record a fixture. `judge-run.md` is `manual`, the `/judge-run` command. A v3 run showed the always files and the auto file in context, and named aws-cost after reading `infra/template.json` (spec 05 task 7.2 notes).

**Hooks.** `.kiro/hooks/` has a PreToolUse guard that blocks any direct write to the evidence log, a PostFileSave fixture check, and a PostTaskExec hook that appends a hash-chained evidence entry. Counted from the hook trace at 17:20 UTC on Dec 3, 2026, they had run 1,323, 14 and 15 times. One more PostTaskExec run at 17:21 UTC, from the CLI's spec task runner (`kiro-cli chat --mode spec`), wrote entry 78, the first task entry from the CLI. Counts and method: `docs/agent-runs/hook-runs-2026-12-03.md`.

**Custom agents.** `.kiro/agents/privacy-warden.json` is read-only (no write tool, shell limited by permission rules). Its SessionStart hook puts the privacy sweep's counts in its context, and its Stop hook runs the fixture check and the evidence check. Its first run found one detector false positive, a public-looking test IP and three rules that were too wide. All were fixed with tests except the commit author address, left for the owner: `docs/agent-runs/privacy-warden-2026-12-03.md`. `.kiro/agents/house-critic.json` takes fresh screenshots of the live page in a SessionStart hook, then scores it against the Costume Contest brief (haunting 5, polished 6, function 8). Two of its five fixes were made: lamp-lit rooms, a dusk light theme and glowing ghosts at night. The other three need a spec 02 revision: `docs/agent-runs/house-critic-2026-12-03.md`.

**Property-based tests.** Vitest and fast-check. 55 properties, P01.1 to P06.8, declared across the design.md files of specs 01 to 06 (spec 07 adds example tests only), cover the category normalizer, address matching, budgets and retries, the cache, every classification, the honesty gate, logging privacy, rate limits, the letter, the model check, the MCP guard, the words caps, the field study report, the nearby counts, the progress events, the voice check, the tally marks, the Pipe Test and the theme store. `scripts/property-ids.test.ts` fails if any property in any design.md has no test that names it. Tests never touch the network. They read recorded fixtures, which hold only the test address and the placeholder street EXAMPLE. CI runs every test with `npm test`, then the visual check: 554 tests in 54 files passed in ci run https://github.com/usv240/what-haunts-this-house/actions/runs/47371205288 on Dec 4, 2026.

**Evidence log.** `.kiro/EVIDENCE.md` is append-only and hash-chained. Only the PostTaskExec hook and the Vitest reporter write it, the reporter for each failed property test. `npm run evidence:verify` checks it in CI.

**Cloud sessions.** A first Kiro cloud session (`kiro-cli chat --cloud`) stopped at the sandbox's clone, with "No user principal found for this instance" (`docs/agent-runs/cloud-session-2026-12-03.md`); it is in the friction log. A second, `kiro-cli chat --cloud --repo usv240/what-haunts-this-house`, read a fresh clone as a first-time judge. Its sandbox said its network mode was "allow all", but its proxy answered HTTP 403 for the live site, the function URL and npm. That came from the sandbox, not the project. It ran `npm run check:fixtures` and `npm run evidence:verify` offline, spoke to the MCP server over stdio, and listed ten fixes: `docs/agent-runs/cloud-judge-what-haunts-this-house-2026-12-03.md`. Spec 06 task 9 made all ten: the offline path with expected output, the power and MCP section below, the `mcp.json` note, plain words in `explain_ghost`, the number and a screenshot above the steps, the blocked-link note, the Haiku price with its source in `docs/server-version.md`, the measured time in place of "about ten seconds", the date corrections, and the move of the cost and redeploy detail out of the README. Kiro Crew is next.

**Unexpected uses.** The privacy warden's Stop hook runs the same checks CI runs, so every agent session ends with the evidence chain and the fixtures checked. The MCP server and the sweep share one detector of values that could point to a home. The tool that answers questions in chat therefore refuses exactly what the repository sweep would flag. The power then ships that detector to any other builder's Kiro.

**Visual check.** `scripts/visual-check.ts` opens the static build in headless Chrome at 390, 768 and 1440 px, day and night. It fails on any overlap, sideways scroll, axe violation, a ghost under 3:1 against the drawing, or motion with reduced motion set. CI runs it on every push.

## Kiro power and MCP server

`packages/mcp` is a stdio MCP server, with no dependency, over the app's own records service. It has three read-only, count-only tools: `records_for_address`, `claims_count` and `explain_ghost`. Every answer passes an output guard that refuses any address, ZIP code with a date, coordinates, tract id, IP or Locid. `npm run build:mcp` bundles it into `powers/haunted-records/server/haunted-records-mcp.mjs`, and CI checks the bundle with `npm run check:mcp`.

`powers/haunted-records/` is this project's power in the Agent Plugins format: `plugin.json`, `mcp.json` with the bundled server, `dev.kiro/INSTRUCTIONS.md`, two steering files (records without the home, ghost lines) and an `explain-house-records` skill. Install it from the repository root:

```
kiro-cli powers install ./powers/haunted-records
```

This is the command used in `docs/agent-runs/power-haunted-records-2026-12-03.md`, where one chat run used the power to explain 1300 Perdido St.

Without installing the power, `.kiro/settings/mcp.json` starts the same server when Kiro opens this repository's root folder. Its path, `powers/haunted-records/server/haunted-records-mcp.mjs`, is relative to that folder. Kiro's MCP configuration page (https://kiro.dev/docs/mcp/configuration/, read Dec 4, 2026) documents `${...}` expansion for environment variables but no workspace folder variable, so the path stays relative: open the repository root, not a parent folder.

One example call, recorded in `docs/mcp-runs/haunted-records-mcp-2026-12-03.md` from a Kiro CLI run on Dec 3, 2026: `claims_count` with `zip5` `70112` answered `{"claims": 1183, "yearsWithClaims": 42, "scope": "in this ZIP code"}`. In the same run, `records_for_address` for the test address answered 5 ghosts and 39 disaster declarations for "this parish", and two calls that asked for a Locid and a tract id were refused. `explain_ghost` also takes plain words: `{"ghost": "radon"}` answers with The Cellar Breath, its record (the EPA Map of Radon Zones, 1993), its rating rule (a ghost in radon zone 1 only), its room (Basement and cellar) and its source link. A name it does not know gets a list of every ghost name and all 18 hazard codes. The AWS MCP server read the deployed stack and confirmed reserved concurrency 2, 1-day logs, the CORS origin and the budget (`docs/mcp-runs/aws-mcp-stack-check-2026-12-03.md`). It also read the Lambda prices behind the cost figures. The published AWS Core power reviewed `infra/template.json`; its finding about unconstrained model parameters is fixed and tested (`docs/agent-runs/power-aws-core-template-review-2026-12-03.md`).

## Run it locally

Needs Node.js 22.18 or later.

```
npm ci
npm test                  # Vitest, once
npm run typecheck         # TypeScript 7 over every package
npm run check:fixtures    # every fixture parses and holds only allowed addresses
npm run evidence:verify   # the hash chain in .kiro/EVIDENCE.md
npm run build:pages       # static site into packages/web/out
node scripts/visual-check.ts   # Chrome or Edge, headless, on that build at 390, 768 and 1440 px
npm run build:server      # server version (next build)
npm run build:lambda      # the function for infra/template.json
npm run build:mcp         # the haunted-records MCP server, into powers/haunted-records/server
node scripts/privacy-sweep.ts --logs   # the privacy warden's sweep (the logs part needs the AWS CLI)
npm run field-study       # the field study in docs/field-study.md; it calls the live sources
```

## Third-party material and pre-existing work

Pre-existing work: docs/brief.md (Nov 14, 2026, written with Claude Code before Kiro work began). No code, data or users are shared with any other entry.

Direct dependencies:

| Package | Version | Licence | Use |
|---|---|---|---|
| next | 15.5.29 | MIT | the page and the server routes |
| react, react-dom | 19.1.10 | MIT | the page |
| @aws-sdk/client-bedrock-runtime | 3.1184.0 | Apache-2.0 | the model step on the server version |
| typescript | 7.0.2 (root), 5.9.3 (packages/web, for Next only) | Apache-2.0 | type checking |
| vitest | 5.1.1 | MIT | tests |
| fast-check | 4.10.3 | MIT | property tests |
| jsdom | 31.0.1 | MIT | page tests |
| axe-core | 4.14.1 | MPL-2.0 | accessibility tests |
| cross-env | 10.1.0 | MIT | build script |
| rolldown | 1.2.19 | MIT | bundles the Lambda function |
| @types/node, @types/react, @types/react-dom, @types/jsdom | 26.6.6, 19.3.3, 19.3.0, 30.0.0 | MIT | types |

Their own dependencies are listed with licences in `package-lock.json`. No image or icon is downloaded: the house, the ghosts and the info icon are drawn in SVG and CSS.

One font is bundled: Fraunces, weight 800, Latin subset, by the Fraunces Project Authors, under the SIL Open Font License 1.1 (packages/web/app/fraunces-OFL.txt). It sets only the title and the "4 million" number, and is served from this site, not from a font service. The rest of the page uses system fonts.

Model: Claude Haiku 5.5 by Anthropic, through Amazon Bedrock, called only by the server version, under the AWS Service Terms and Anthropic's terms for Bedrock.

Data sources, all public and keyless:

| Source | Publisher | Terms |
|---|---|---|
| Census Geocoder, https://geocoding.geo.census.gov | US Census Bureau | US federal government work, public domain |
| National Flood Hazard Layer, https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer | FEMA | US federal government work, public domain |
| National Risk Index, census tracts (December 2025), https://www.fema.gov/flood-maps/products-tools/national-risk-index | FEMA | US federal government work, public domain |
| OpenFEMA Disaster Declarations Summaries v2 and FIMA NFIP Redacted Claims v3, https://www.fema.gov/about/reports-and-data/openfema | FEMA | OpenFEMA terms and conditions: public data, no endorsement implied |
| Community Water System Service Area Boundaries, https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer | US EPA | US federal government work, public domain; boundaries are estimates |
| Map of Radon Zones (1993), https://geodata.epa.gov/arcgis/rest/services/ORD/ROE_Radon/MapServer | US EPA | US federal government work, public domain |
| New York State Lead Service Line Inventory, https://health.data.ny.gov/d/j63k-4n92 | New York State Department of Health | Open NY terms of use |
| Service line inventory layers of seven water systems, read as counts only; each layer URL is in docs/sources/verified.md Part 7 | Philadelphia Water Department, San Antonio Water System, Dallas Water Utilities, Denver Water, Detroit Water and Sewerage Department, DC Water, Pittsburgh Water | Public ArcGIS layers published by each system |

The page makes no claim about a building beyond its flood zone and, where the New York inventory lists it, its service line. Ratings describe the census tract, the county or the ZIP code, and the page says which.

## Licence

Apache-2.0. See LICENSE.
