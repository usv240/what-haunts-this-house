# What Haunts This House

Kiroween 2026 entry, Costume Contest category. Apache-2.0.

## Judges: try it

**Live:** https://usv240.github.io/what-haunts-this-house/

1. Press **Sample: 1300 Perdido St, New Orleans**. Ghosts appear in the drawn house from recorded public replies, with no network call, so the sample works even if a source is down.
2. Press **Sample: 16 Example Ave, New York (edited)** to see the lead service line ghost in the basement. That address and its inventory row are edited so they point to no real home.
3. Type your own US address. Your browser asks each public source directly and the house fills in within about ten seconds. A few seconds later, each ghost may say one short line in its own voice, written by Claude Haiku 5.5 on Amazon Bedrock through the server version below. Each of those lines is marked "Written by a model". The record lines and the letter are always templates.
4. Press any ghost, quiet lamp or list entry to open its source panel: the record as the source sent it, its version, and a link to the public record. Press any "i" for a plain definition.
5. Scroll to "Questions to ask before you sign" for the letter to the seller or landlord. Copy or print it.

Each room with a record has a number on the drawing. The room card with the same number lists what was checked there. The "Night" button switches to the dark theme. With reduced motion set in your system, the ghosts stand still in their final pose.

![The Perdido sample at 1440 px: ghosts on the roof, the walls and the ground floor, numbered rooms, and room cards with the quiet records](docs/screenshots/perdido-1440.png)

At 390 px the room cards sit under the drawing: [docs/screenshots/perdido-390.png](docs/screenshots/perdido-390.png). Both were taken by `scripts/visual-check.ts` with reduced motion set.

## What it does

Type any US address and meet what haunts it. Each ghost is one public record rated high for that place: a hazard rated "Relatively High" or "Very High" for the census tract by the FEMA National Risk Index, a special flood hazard area at the address point, EPA radon zone 1 for the county, or, in New York State, a service line the state inventory lists as lead, galvanized requiring replacement, or not yet identified. Every other record is a lit, quiet room, so you see what was checked. The county's federal disaster declarations are marks on the attic door frame. A house with no ghosts reads "No high ratings on these records." The page never says a home is free of hazards. The lead service line record covers New York State only today. For an address in another state, the basement card says so and names the water system that likely serves the address, from EPA's service area map.

The page then writes a polite letter with the questions to ask about flood damage, insurance claims and repairs, the documents to request, the county's disaster declarations and the NFIP claims count for the ZIP code. With a lead or unknown service line it also writes a request to the water system that likely serves the address.

One number from the New York inventory (docs/headline.md): 2,479,527 of its 5,863,097 service lines are lead (418,101), galvanized requiring replacement (48,066), or not yet identified (2,013,360), counted on Dec 3, 2026 from rows updated Oct 6, 2026.

## Two versions of the same page

| | Static site (live link above) | Server version |
|---|---|---|
| Host | GitHub Pages, built by `.github/workflows/pages.yml` | One AWS Lambda function behind a function URL, from `infra/template.json`. `amplify.yml` is a second way to host it, on Amplify Hosting. |
| Who calls the sources | Your browser, directly. No proxy. | Our route handlers (`/api/records`, `/api/claims`) |
| Ghost lines | Templates. Each ghost may also say one voice line from the server version's `/api/words` when it answers | Templates. Each ghost may also say one voice line from Claude Haiku 5.5 on Amazon Bedrock (`/api/words`) when it passes the voice check |
| Cache | Page memory, 24 hours, 500 entries | Server memory, same rules |
| Rate limits | None of ours | 10 lookups per client and 120 per instance per minute |
### Which sources answer a browser

Checked on Dec 3, 2026 (docs/sources/verified.md Part 6). All eight are read by the static site:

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

Only the model step needs a server, because it needs AWS credentials. The static site asks the server version's `/api/words` for it, as the next section says.

Privacy: on the static site your browser sends the query to each source, so each source sees the address or point it is asked about and your network address. When the server version answers, the page also sends it the records behind each ghost, without the address: the service line record goes without `street_address`, `zip_code` and `locality`. The page says so in the section "What this page reads and keeps" under the address field. The page sets no cookie, keeps nothing in the URL, writes no log and loads no analytics. It stores one value in the browser: the key `whth-theme`, holding "night" or "light" for the theme. The server version logs only the source name, result kind, HTTP status, duration, tract and county code, and keeps its log for 1 day.

## Server version

**Function URL:** https://lplzbyfhi47ami4wxwnw63hshe0taiwc.lambda-url.us-east-1.on.aws

It answers POST only, at `/api/records` (body `{"address": "..."}`), `/api/claims` (body `{"zip5": "..."}`) and `/api/words` (body `{"items": [...]}`). Browsers may call it from https://usv240.github.io only.

What it adds to the static site:

- Each ghost can say one line in its own voice, written by Claude Haiku 5.5 on Amazon Bedrock, beside its record line. The function and then the page check every voice line (`packages/records/src/voice-check.ts`): no digit or number word, no word that honesty rules H1 and H4 ban, no hazard but the ghost's own, and at most 90 characters. A line that fails is dropped, and the ghost stays silent. Each voice line is marked "Written by a model" right after it, in the ghost list and the source panel. The record lines and the letter, on screen, copied or printed, are always the templates.
- If the function is down, slow (8 seconds) or refuses, the ghosts stay silent and nothing else on the page changes. The records always come from your browser, so the static site works without the function.
- The same records and claims routes as the Next.js server version, with the rate limits.

Cost guards:

| Guard | Setting |
|---|---|
| Reserved concurrency | 2. At most two requests run at once. |
| Timeout | 15 seconds per request. The routes stop sooner: 9 seconds for records, 10 for claims, 8 for words. |
| Model output | At most 1,000 output tokens per call (`MODEL_MAX_TOKENS`). A reply cut short fails to parse, and the ghosts stay silent. |
| Words input | At most 8,192 bytes and 21 items per request (`MAX_WORDS_BYTES`, `MAX_WORDS_ITEMS`), refused with HTTP 400 before any model call. The fullest house, 21 findings, sends about 7,000 bytes. |
| Model calls | At most 1 words request per instance per minute reaches the model, from all clients together (`WORDS_PER_INSTANCE`). A second one gets HTTP 429, and the ghosts stay silent. |
| Logs | JSON log format with the system log level at WARN, so Lambda writes no start, end or report line per call. Kept for 1 day. |
| CORS | https://usv240.github.io only, POST, `content-type` header, no credentials. |
| Rate limits | 10 lookups or word requests per client IP and 10 claims requests per minute, keyed by a salted hash of the function URL's source IP. A sent `X-Forwarded-For` is ignored. |
| Budget | An AWS Budgets alert at 10 US dollars a month, at 80 percent of actual cost and 100 percent of forecast cost. The address is a deploy parameter, never in the repository. |
| Role | `bedrock:InvokeModel` on the `us.anthropic.claude-haiku-5-5` inference profile and on `anthropic.claude-haiku-5-5` through that profile only, plus `logs:CreateLogStream` and `logs:PutLogEvents` on its own log group. |

Worst-case hour, if someone floods the function (`packages/lambda/src/cost.ts`, checked by `packages/lambda/test/cost.test.ts`): about 0.46 US dollars. Bedrock 0.19 (120 model calls of at most 9,023 input and 1,000 output tokens), Lambda compute 0.05 (2 instances for the whole hour), requests 0.14 (200 calls a second, above the 162 a second a burst reached on Dec 3), logs 0.07 and data out 0.01. Before spec 05 the same flood could cost about 30.9 US dollars an hour, almost all of it Bedrock. The Lambda prices come from the AWS Price List API. The Claude Haiku 5.5 price (0.11 and 0.55 US dollars per million input and output tokens) comes from third-party listings, because the Price List API had no entry for it on Dec 3, 2026. The figure assumes nobody can make Lambda replace an instance at will: a new instance starts with a fresh limit.

### Redeploy it

Needs an AWS account with access to Claude Haiku 5.5 in Amazon Bedrock, and Node.js 22.18 or later. The template reserves 2 concurrent executions, and Lambda keeps 10 unreserved, so the account's concurrency quota must be at least 12. A new account at the default quota of 10 fails at create time.

```
npm ci
npm run build:lambda      # bundles packages/lambda into packages/lambda/dist/index.mjs
```

With the AWS SAM CLI:

```
sam deploy --template-file infra/template.json --stack-name what-haunts-this-house --resolve-s3 --capabilities CAPABILITY_IAM --parameter-overrides AlertEmail=<your existing budget address>
```

With the AWS CLI only (this is how it was deployed):

```
aws cloudformation package --template-file infra/template.json --s3-bucket <a bucket you own> --use-json --output-template-file infra/packaged.json
aws cloudformation deploy --template-file infra/packaged.json --stack-name what-haunts-this-house --capabilities CAPABILITY_IAM CAPABILITY_AUTO_EXPAND --parameter-overrides AlertEmail=<your existing budget address>
aws cloudformation describe-stacks --stack-name what-haunts-this-house --query "Stacks[0].Outputs"
```

Leave out `AlertEmail` to make no budget. `infra/packaged.json` is ignored by git. To point a fork's static site at your function, set `WHTH_SERVER_URL` in `.github/workflows/pages.yml` and put your site's origin in `AllowOrigins` in `infra/template.json`.

### Amplify Hosting (second way)

`amplify.yml` builds the whole Next.js server version, page and routes, on Amplify Hosting. It needs the owner to connect the GitHub repository in the Amplify console, set the app root to `packages/web`, add a compute role with the Bedrock permission above, and, after the first deploy, check which `X-Forwarded-For` entry holds the viewer address (spec 01, 01:17.6). It is not deployed.
## How Kiro built this

The brief, docs/brief.md, was written with Claude Code on Nov 14, 2026, before any Kiro work. It is pre-existing work. Every other file was written by Kiro: the IDE through November, then Kiro CLI 3.8.1 from Dec 3. Each paragraph below names the files and the run record a judge can open.

**Specs.** `.kiro/specs/01-address-to-records` to `05-full-kiro-toolbox`, each with requirements in EARS form, a design with numbered correctness properties, and tasks. Tests cite criteria by id (`01:6.7`). Spec 05 is this round: the power, the MCP server, the agents, the cost caps and the hook and steering checks. Its tasks.md notes say, for each task, the Red run, the Green run and the ci run that closed it.

**Steering.** Ten files in `.kiro/steering/`. Five are `always`, because they govern every line of text, every source call and every task: product, data, honesty (rules H1 to H9, each tested by name), copy and testing. `design.md`, `aws-cost.md` and `mcp-tools.md` are `fileMatch`, so the page, cost and tool rules load only when that code is touched. `fixtures.md` is `auto` and loads when someone asks to record a fixture. `judge-run.md` is `manual`, the `/judge-run` command. A v3 run showed the always files and the auto file in context, and named aws-cost after reading `infra/template.json` (spec 05 task 7.2 notes).

**Hooks.** `.kiro/hooks/` has a PreToolUse guard that blocks any direct write to the evidence log (1,323 runs), a PostFileSave fixture check (14 runs), and a PostTaskExec hook that appends a hash-chained evidence entry (16 runs). In spec 05 the CLI's spec task runner (`kiro-cli chat --mode spec`) ran task 7.1 and its hook wrote entry 78, the first task entry from the CLI. Counts from the hook trace: `docs/agent-runs/hook-runs-2026-12-03.md`.

**Custom agents.** `.kiro/agents/privacy-warden.json` is read-only (no write tool, shell limited by permission rules). Its SessionStart hook puts the privacy sweep's counts in its context, and its Stop hook runs the fixture check and the evidence check. Its first run found one detector false positive, a public-looking test IP and three rules that were too wide. All were fixed with tests except the commit author address, left for the owner: `docs/agent-runs/privacy-warden-2026-12-03.md`. `.kiro/agents/house-critic.json` takes fresh screenshots of the live page in a SessionStart hook, then scores it against the Costume Contest brief (haunting 5, polished 6, function 8). Two of its five fixes were made: lamp-lit rooms, a dusk light theme and glowing ghosts at night. The other three need a spec 02 revision: `docs/agent-runs/house-critic-2026-12-03.md`.

**MCP.** `packages/mcp` is a stdio MCP server, with no dependency, over the app's own records service. It has three read-only, count-only tools: `records_for_address`, `claims_count` and `explain_ghost`. Every answer passes an output guard that refuses any address, ZIP code with a date, coordinates, tract id, IP or Locid. `.kiro/settings/mcp.json` starts it. A Kiro run called it five times for the test address, and two of the calls were refused as they should be: `docs/mcp-runs/haunted-records-mcp-2026-12-03.md`. The AWS MCP server read the deployed stack and confirmed reserved concurrency 2, 1-day logs, the CORS origin and the budget (`docs/mcp-runs/aws-mcp-stack-check-2026-12-03.md`). It also read the Lambda prices behind the cost figures.

**Powers.** `powers/haunted-records/` is this project's power in the Agent Plugins format: `plugin.json`, `mcp.json` with the bundled server, `dev.kiro/INSTRUCTIONS.md`, two steering files (records without the home, ghost lines) and an `explain-house-records` skill. It installs with `kiro-cli powers install ./powers/haunted-records`. One chat run used it to explain 1300 Perdido St (`docs/agent-runs/power-haunted-records-2026-12-03.md`). That run showed the tool gave no rating, so a rating word was added. The published AWS Core power reviewed `infra/template.json`. Its finding about unconstrained model parameters is fixed and tested (`docs/agent-runs/power-aws-core-template-review-2026-12-03.md`).

**Property-based tests.** Vitest and fast-check. 47 properties, P01.1 to P05.5, cover the category normalizer, address matching, budgets and retries, the cache, every classification, the honesty gate, logging privacy, rate limits, the letter, the model check, the MCP guard and the words caps. `scripts/property-ids.test.ts` fails if any property in any design.md has no test that names it. Tests never touch the network. They read recorded fixtures, which hold only the test address and the placeholder street EXAMPLE.

**Evidence log.** `.kiro/EVIDENCE.md` is append-only and hash-chained. Only the PostTaskExec hook and the Vitest reporter write it, the reporter for each failed property test. `npm run evidence:verify` checks it in CI.

**A second surface.** A Kiro cloud session started (`kiro-cli chat --cloud`). Attaching the repository needs a GitHub connection in Kiro Web, and the sandbox's clone of the public repository was refused with "No user principal found for this instance". So the walkthrough did not run: `docs/agent-runs/cloud-session-2026-12-03.md`. Kiro Crew was not installed and is not claimed.

**Unexpected uses.** The privacy warden's Stop hook runs the same checks CI runs, so an agent cannot end a session with a broken evidence chain or a bad fixture without saying so. The MCP server and the sweep share one detector of values that could point to a home. The tool that answers questions in chat therefore refuses exactly what the repository sweep would flag. The power then ships that detector to any other builder's Kiro.

**Visual check.** `scripts/visual-check.ts` opens the static build in headless Chrome at 390, 768 and 1440 px, day and night. It fails on any overlap, sideways scroll, axe violation, a ghost under 3:1 against the drawing, or motion with reduced motion set. CI runs it on every push.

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

Their own dependencies are listed with licences in `package-lock.json`. No image, font or icon is downloaded: the house and ghosts are drawn in SVG and CSS, and the page uses system fonts.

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

The page makes no claim about a building beyond its flood zone and, where the New York inventory lists it, its service line. Ratings describe the census tract, the county or the ZIP code, and the page says which.

## Licence

Apache-2.0. See LICENSE.
