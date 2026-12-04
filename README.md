# What Haunts This House

Type any US address and meet what haunts it: the lead service line, the flood zone, the natural hazards and the radon zone on public record appear as ghosts in a drawn house, each with its source, followed by a letter of questions to ask the seller or landlord before you sign.

- Live site, no login: https://usv240.github.io/what-haunts-this-house/
- Demo video: https://youtu.be/HRXTW3KeDdM
- Code: https://github.com/usv240/what-haunts-this-house

Kiroween 2026 entry, Costume Contest category. Apache-2.0.

## Why it matters

> New York's water systems have not yet identified the material of over two million service lines. Families buying there deserve to know before signing.

The numbers behind it:

- **2,013,360 service lines not yet identified in New York.** 2,479,527 of the 5,863,097 service lines in the New York State Lead Service Line Inventory are lead (418,101), galvanized requiring replacement (48,066), or not yet identified (2,013,360). Counted Dec 3, 2026 from rows updated Oct 6, 2026. Source: New York State Lead Service Line Inventory, https://health.data.ny.gov/d/j63k-4n92 ([docs/headline.md](docs/headline.md)).
- **4 million lead service lines across the US.** EPA's 7th Drinking Water Infrastructure Needs Survey: "The 7th DWINSA now estimates a total of four million lead service lines." Page updated May 20, 2026. https://www.epa.gov/dwsrf/epas-7th-drinking-water-infrastructure-needs-survey-and-assessment
- **Who it reaches.** CDC: "Even low levels of lead in blood are associated with developmental delays, difficulty learning, and behavioral issues." https://www.cdc.gov/lead-prevention/about/index.html
- **Who it can help.** 11.6 percent of people in the US moved to a different home in 2025. Census, American Community Survey 2025, https://www.census.gov/topics/population/migration/guidance/acs-1yr.html
- **What a line costs.** Replacing the customer-owned part of a lead service line costs $1,920 to $5,400, median $3,273, EPA estimates. Federal Register, 89 FR 86418, footnote 22, Oct 30, 2024.
- **Measured by this project.** In a held-out field study of 50 public buildings, the house was drawn for 48 of 50, with a median of 2.0 s and a 90th percentile of 5.5 s to the house. Run Dec 4, 2026 ([docs/field-study.md](docs/field-study.md)).

## Judges: try it in 2 minutes

![The first screen at 1440 px: the empty house with the address form on its doorstep](docs/screenshots/first-screen-1440.png)

1. Open https://usv240.github.io/what-haunts-this-house/. You see the sourced opening lines, an empty drawn house with the address form on its doorstep, and "New here?" beside it.
2. Press **Sample: 1300 Perdido St, New Orleans**. It plays recorded public replies, so it works even if a source is down. A status list, "The records, as they arrive", moves each source from Waiting to Reading to Answered. Each room lights as its source answers, and the ghosts enter one after another. The county's disaster declarations are tally marks on the attic door frame.
3. Press any ghost or quiet lamp. Its source panel opens with the record as the source sent it, its version and a link to the public record.
4. Press **Sample: 16 Example Ave, New York (edited)**. The service line ghost appears in the basement. In the basement card, press **Check the pipe yourself** for EPA's Protect Your Tap steps, then pick what you found.
5. Scroll to **Questions to ask before you sign**. Copy or print the letter to the seller or landlord.
6. Type your own US address. Your browser asks each public source directly, and the house is drawn in seconds.
7. Press **Night** for the dark theme. With reduced motion set in your system, the ghosts stand still.

The full walk-through, with what to expect at each step and an offline path, is in [docs/judge-guide.md](docs/judge-guide.md).

## Features

- One address field for any US address, read by the Census geocoder.
- Nine public sources, all keyless, read from the browser on the static site.
- A ghost for each record rated high: a hazard rated "Relatively High" or "Very High" for the census tract, a special flood hazard area at the address point, EPA radon zone 1 for the county, and in New York State a service line listed as lead, galvanized requiring replacement, or not yet identified.
- Every other record is a lit, quiet room, so you see what was checked. A house with no ghosts reads "No high ratings on these records."
- A source panel for every ghost and room, with the record, its version and a link.
- Counts of service lines within 250 meters of the address in seven water systems: Philadelphia, San Antonio, Dallas, Denver, Detroit, DC Water and Pittsburgh.
- The water system that likely serves the address, from EPA's service area map, and a request to send it.
- A polite letter to the seller or landlord, with the county's disaster declarations and the NFIP claims count for the ZIP code. Copy or print.
- The flood insurance statement, shown exactly when FEMA marks the point as a special flood hazard area.
- One short voice line per ghost from Claude Haiku 5.5 on Amazon Bedrock, checked before it shows and marked "Written by a model." The record lines and the letter are always templates.
- Day and night themes, a mobile layout and a reduced-motion version.
- No account, no cookie, nothing in the URL, no analytics.

## The research

**Field study.** On Dec 4, 2026, `scripts/field-study.ts` looked up 50 public buildings (town halls, courthouses and libraries from OpenStreetMap): 15 in New York State and 5 in each of the seven cities with nearby counts. It measured the time from lookup to the house, the rooms filled and each source's result. The house was drawn for 48 of 50, median 2.0 s, 90th percentile 5.5 s. The method and results are in [docs/field-study.md](docs/field-study.md). Rerun it with `npm run field-study`, which calls the live sources.

**Public sources.** Each call and result was checked without a key and is recorded in [docs/sources/verified.md](docs/sources/verified.md).

| Source | Publisher | Link |
|---|---|---|
| Census Geocoder | US Census Bureau | https://geocoding.geo.census.gov |
| National Flood Hazard Layer, layer 28 | FEMA | https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer |
| National Risk Index, census tracts | FEMA | https://www.fema.gov/flood-maps/products-tools/national-risk-index |
| Disaster Declarations Summaries v2 | OpenFEMA | https://www.fema.gov/about/reports-and-data/openfema |
| NFIP Redacted Claims v3 | OpenFEMA | https://www.fema.gov/about/reports-and-data/openfema |
| Community Water System Service Area Boundaries | US EPA | https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer |
| Map of Radon Zones (1993) | US EPA | https://geodata.epa.gov/arcgis/rest/services/ORD/ROE_Radon/MapServer |
| Lead Service Line Inventory | New York State Department of Health | https://health.data.ny.gov/d/j63k-4n92 |
| Service line layers of seven water systems, counts only | Each water system | layer URLs in [docs/sources/verified.md](docs/sources/verified.md) Part 7 |

The research on service line layers outside New York is in [docs/research/lsl-sources.md](docs/research/lsl-sources.md).

## Architecture

```mermaid
flowchart LR
  Pages["GitHub Pages: static site"] --> Page["Browser page: house, ghosts, letter"]
  Page --> Records["Records service in the page"]
  Records -->|"JSONP"| Geo["Census geocoder"]
  Records -->|"CORS"| Fed["FEMA and EPA record sources"]
  Records -->|"CORS"| NY["New York lead service line inventory"]
  Records -->|"counts only"| Systems["Seven water system layers"]
  Page -->|"records, no address"| Lambda["AWS Lambda function URL"]
  Lambda --> Bedrock["Amazon Bedrock: Claude Haiku 5.5"]
  Kiro["Kiro CLI with the haunted-records power"] -->|"stdio"| MCP["haunted-records MCP server"]
  MCP --> Fed
```

- The static site is built by `.github/workflows/pages.yml` and served by GitHub Pages. The records service from `packages/records` runs in the page and calls each public source directly, with no proxy. The geocoder is read by JSONP because it sends no CORS header.
- The page sends the records behind each ghost, without the address, to one AWS Lambda function (`infra/template.json`, `packages/lambda`). The function asks Amazon Bedrock for one short voice line per ghost. If it is down or slow, the ghosts stay silent and nothing else changes.
- The MCP server (`packages/mcp`, bundled into `powers/haunted-records/server/`) runs the same records service over stdio for Kiro. Its three tools answer counts only. The arrow to the FEMA and EPA sources stands for all nine sources.
- A Next.js server version with its own routes (`/api/records`, `/api/claims`, `/api/words`) can also be hosted on Amplify Hosting with `amplify.yml`.

Versions, privacy, the browser source table, the server version and its cost guards are in [docs/architecture.md](docs/architecture.md) and [docs/server-version.md](docs/server-version.md).

## Testing

### For judges, on the live site

Use the two built-in samples, which replay recorded replies and need no network call after the page loads:

- **Sample: 1300 Perdido St, New Orleans**: the test address, with flood, hazard and radon records.
- **Sample: 16 Example Ave, New York (edited)**: a New York service line record, edited so it points to no real home.

Then type any US address. The sample replies are in `fixtures/` and `packages/web/src/samples.ts`. If the live link is blocked, the screenshots in [docs/screenshots/](docs/screenshots/) show the Perdido sample at 390 and 1440 px.

### For developers

Needs Node.js 22.18 or later (CI uses Node 24). The commands come from `package.json` and `.github/workflows/ci.yml`.

```
npm ci
npm test                  # Vitest, once (558 tests in 55 files in ci on Dec 4, 2026)
npm run typecheck         # TypeScript over every package
npm run check:fixtures    # expected: fixtures ok
npm run evidence:verify   # the hash chain in .kiro/EVIDENCE.md
npm run check:mcp         # the bundled MCP server matches its source
npm run build:pages       # static site into packages/web/out
node scripts/visual-check.ts   # headless Chrome or Edge on that build at 390, 768 and 1440 px
npm run build:server      # server version (next build)
npm run build:lambda      # the function for infra/template.json
```

To run the server version locally: `npm run dev --workspace @what-haunts/web`. The voice lines need AWS credentials with Bedrock access; without them the ghosts stay silent and the rest of the page works.

Tests never call the network or Bedrock: `tests/setup/no-network.ts` replaces `fetch` with a function that throws, and the tests read recorded fixtures.

## How Kiro built this

The brief, `docs/brief.md`, was written with Claude Code on Nov 14, 2026, before any Kiro work. Every other file was written with Kiro: the IDE through November, then Kiro CLI 3.8.1 from Dec 3.

- **Specs:** seven specs with EARS requirements, numbered correctness properties and tasks, `.kiro/specs/01-address-to-records` to `07-opening-order`.
- **Steering:** ten files, including the honesty rules H1 to H10 that tests cite by name, `.kiro/steering/`.
- **Hooks:** an evidence-log guard, a fixture check on save and a hash-chained task log, `.kiro/hooks/`, writing `.kiro/EVIDENCE.md`.
- **Custom agents:** a read-only privacy warden and a house critic that scores screenshots, `.kiro/agents/`, with runs in `docs/agent-runs/`.
- **MCP:** the haunted-records server, `packages/mcp` and `.kiro/settings/mcp.json`, and the AWS MCP server reading the deployed stack, `docs/mcp-runs/`.
- **Powers:** the haunted-records power, `powers/haunted-records/`, and a review of `infra/template.json` by the AWS Core power, `docs/agent-runs/power-aws-core-template-review-2026-12-03.md`.
- **CLI:** Kiro CLI sessions and the spec task runner from Dec 3, `docs/agent-runs/hook-runs-2026-12-03.md`.
- **Cloud session:** a fresh-clone judge review in a Kiro cloud session, `docs/agent-runs/cloud-judge-what-haunts-this-house-2026-12-03.md`.

The details, counts and run records are in [docs/how-kiro-built-this.md](docs/how-kiro-built-this.md). The friction log is [docs/kiro-feedback.md](docs/kiro-feedback.md).

## Third-party material and licence

Pre-existing work: `docs/brief.md` (Nov 14, 2026, written with Claude Code before Kiro work began). No code, data or users are shared with any other entry.

- Main dependencies: Next.js, React, the AWS SDK for JavaScript (Bedrock Runtime), TypeScript, Vitest, fast-check, jsdom, axe-core, cross-env and rolldown. Versions and licences (MIT, Apache-2.0, MPL-2.0) are in [docs/third-party.md](docs/third-party.md) and `package-lock.json`.
- Font: Fraunces, weight 800, by the Fraunces Project Authors, under the SIL Open Font License 1.1 (`packages/web/app/fraunces-OFL.txt`), served from this site.
- No image or icon is downloaded: the house, the ghosts and the icons are drawn in SVG and CSS.
- Model: Claude Haiku 5.5 by Anthropic, through Amazon Bedrock, called only by the server version.
- Data: all public and keyless. The publishers and terms are in [docs/third-party.md](docs/third-party.md).

The page makes no claim about a building beyond its flood zone and, where the New York inventory lists it, its service line. It is general information, not legal, medical, insurance or engineering advice.

Licence: Apache-2.0. See LICENSE.
