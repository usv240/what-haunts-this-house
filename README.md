# What Haunts This House

Kiroween 2026 entry, Costume Contest category. Apache-2.0.

## Judges: try it

**Live:** https://usv240.github.io/what-haunts-this-house/

1. Press **Sample: 1300 Perdido St, New Orleans**. Ghosts appear in the drawn house from recorded public replies, with no network call, so the sample works even if a source is down.
2. Press **Sample: 16 Example Ave, New York (edited)** to see the lead service line ghost in the basement. That address and its inventory row are edited so they point to no real home.
3. Type your own US address. Your browser asks each public source directly and the house fills in within about ten seconds.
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
| Host | GitHub Pages, built by `.github/workflows/pages.yml` | AWS Amplify Hosting, built by `amplify.yml` |
| Who calls the sources | Your browser, directly. No proxy. | Our Next.js route handlers (`/api/records`, `/api/claims`) |
| Ghost lines | Templates | Templates, or a sentence from Claude Haiku 5.5 on Amazon Bedrock (`/api/words`) when it passes the number-and-date check |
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

Only the model step needs a server, because it needs AWS credentials. On the static site it is off, and the page says so.

Privacy: on the static site your browser sends the query to each source, so each source sees the address or point it is asked about and your network address. The page sets no cookie, uses no storage, keeps nothing in the URL, writes no log and loads no analytics. The server version logs only the source name, result kind, HTTP status, duration, tract and county code.

## Deploying the server version (owner steps)

The server version is built and its routes are tested, but it is not deployed. Deploying it needs an AWS account step this machine does not have:

1. In the Amplify console, create an app from the GitHub repository `usv240/what-haunts-this-house`, branch `main`. Authorize the Amplify GitHub app when asked.
2. Mark it as a monorepo and set the app root to `packages/web`. Amplify reads `amplify.yml`. Framework: Next.js SSR.
3. Give the app a compute role (Hosting, then Compute settings) with `bedrock:InvokeModel` on the inference profile `us.anthropic.claude-haiku-5-5` and its foundation model in the regions the profile routes to. Enable access to Claude Haiku 5.5 in the Bedrock console if your account asks for it.
4. Optional environment variables: `WHTH_MODEL_ID` (default `us.anthropic.claude-haiku-5-5`) and `WHTH_BEDROCK_REGION` (default `us-east-1`).
5. After the first deploy, check which `X-Forwarded-For` entry holds the viewer address (spec 01, 01:17.6). Until then the rate limit may key every client the same.

## How Kiro built this

- **Brief first.** docs/brief.md was written with Claude Code on Nov 14, 2026, before any Kiro work. It is pre-existing work, disclosed here.
- **Steering.** `.kiro/steering/` holds the product, data, honesty, copy, design and testing rules. The honesty rules H1 to H9 (scope words, "not yet identified", street-level matches, never "safe", numbers from the records, source links, the flood insurance statement, no personal data, "likely serves") are each tested by name.
- **Specs.** `.kiro/specs/01-address-to-records`, `02-ghost-house`, `03-the-letter` and `04-headline-and-deploy`, each with requirements, design and tasks. The Dec 4 shipping scope is recorded as spec 01 requirements rev 0.8, spec 02 rev 0.2 (the phone layout, Dec 3) and specs 03 and 04 rev 0.1.
- **Tests.** Vitest and fast-check. Property tests cover the category normalizer, address matching, query literals, budgets and retries, the cache, every classification, the honesty gate on every line, the bundle, logging privacy, rate limits, the JSONP client, the view model, the letter and the model check. Tests never touch the network: they read recorded fixtures in `fixtures/`, which hold only the test address 1300 Perdido St and the placeholder street EXAMPLE.
- **Hooks.** `.kiro/hooks/` has a fixture check on save, an evidence log entry when a spec task completes, and a guard that blocks direct edits of the evidence log.
- **Evidence log.** `.kiro/EVIDENCE.md` is append-only and hash-chained, written only by `scripts/evidence.ts`. The Vitest reporter adds an entry for each failed property test. Check it with `npm run evidence:verify`; CI runs that check.
- **CLI notes.** Work from Dec 3 ran in the Kiro CLI, where IDE hooks do not fire. The fixture check was run by hand on each new fixture. The evidence task entry could not be written by hand, because the guard hook blocks that command outside the hook; failed property tests were still logged by the reporter. Full suites run in GitHub Actions (`.github/workflows/ci.yml`). In CI run 47065136864 on Dec 3, 381 tests in 29 files passed. `.kiro/README.md` lists every task that has no task entry in the evidence log, and says why none could be added from the CLI without weakening the guard.
- **Visual check.** `scripts/visual-check.ts` opens the static build in headless Chrome at 390, 768 and 1440 px, in the day and night themes, on the first screen, after each sample and with a source panel open. It fails if any text, ghost or room number overlaps another, if the page scrolls sideways, if axe-core (colour contrast on) finds a violation, if a ghost is hidden, outside the drawing or under 3:1 against it, or if anything moves with reduced motion set. CI runs it on every push and keeps the screenshots as an artifact.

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
| @types/node, @types/react, @types/react-dom, @types/jsdom | 26.6.6, 19.3.3, 19.3.0, 30.0.0 | MIT | types |

Their own dependencies are listed with licences in `package-lock.json`. No image, font or icon is downloaded: the house and ghosts are drawn in SVG and CSS, and the page uses system fonts.

Model: Claude Haiku 5.5 by Anthropic, through Amazon Bedrock, on the server version only, under the AWS Service Terms and Anthropic's terms for Bedrock.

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
